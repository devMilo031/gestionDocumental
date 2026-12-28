import { DatePipe } from '@angular/common';
import { HttpEventType } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { isDocumentConflict, problemMessage } from '../../core/utils/problem-message';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
  ConfirmDialogResult,
} from '../../shared/components/confirm-dialog.component';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import { AuditTimelineComponent } from '../audit/audit-timeline.component';
import {
  ALLOWED_FILE_EXTENSIONS,
  AuditEntryResponse,
  DOCUMENT_STATUS_LABELS,
  DocumentDetailResponse,
  DocumentStatus,
  DocumentVersionResponse,
  MAX_FILE_SIZE_BYTES,
} from './document.model';
import { DocumentService } from './document.service';
import { DocumentVersionsComponent } from './document-versions.component';
import {
  SendToReviewDialog,
  SendToReviewDialogData,
  SendToReviewDialogResult,
} from './send-to-review.dialog';

/** Detalle del documento: acciones por estado/rol, versiones y timeline (HU-03/HU-04). */
@Component({
  selector: 'app-document-detail',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    MatTooltipModule,
    AuditTimelineComponent,
    DocumentVersionsComponent,
    ErrorAlertComponent,
    RelativeTimePipe,
    StatusChipComponent,
  ],
  templateUrl: './document-detail.component.html',
  styleUrl: './document-detail.component.scss',
})
export class DocumentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly documentService = inject(DocumentService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  readonly documentId = this.route.snapshot.paramMap.get('id');
  private readonly numericId = Number(this.documentId);

  readonly document = signal<DocumentDetailResponse | null>(null);
  readonly versions = signal<DocumentVersionResponse[]>([]);
  readonly audit = signal<AuditEntryResponse[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  /** Otra persona cambió el documento: se ofrece recargar. */
  readonly conflict = signal(false);
  readonly uploading = signal(false);
  readonly uploadProgress = signal<number | null>(null);

  readonly acceptedExtensions = ALLOWED_FILE_EXTENSIONS.join(',');
  private readonly maxSizeMb = MAX_FILE_SIZE_BYTES / (1024 * 1024);

  readonly canUpload = computed(() =>
    this.authService.hasAnyRole(['ROLE_ADMIN', 'ROLE_UPLOADER']),
  );
  readonly status = computed(() => this.document()?.status ?? null);
  readonly canSendToReview = computed(
    () =>
      this.canUpload() &&
      (this.status() === 'DRAFT' || this.status() === 'CHANGES_REQUESTED'),
  );
  readonly canUploadNewVersion = computed(
    () => this.canUpload() && this.status() === 'CHANGES_REQUESTED',
  );
  readonly canDelete = computed(
    () =>
      this.canUpload() &&
      (this.status() === 'DRAFT' || this.status() === 'CHANGES_REQUESTED'),
  );
  readonly locked = computed(
    () => this.status() === 'IN_REVIEW' || this.status() === 'APPROVED',
  );

  /** Qué puede hacer ahora la persona con este documento. */
  readonly statusHint = computed<string | null>(() => {
    switch (this.status()) {
      case 'IN_REVIEW':
        return 'Está en revisión y queda bloqueado: no se puede editar ni cargar otra versión hasta que haya una decisión.';
      case 'APPROVED':
        return 'Está aprobado y queda bloqueado: ya no se puede editar ni cargar otra versión.';
      case 'CHANGES_REQUESTED':
        return this.canUpload()
          ? 'Te pidieron cambios. Consulta el comentario en Historial, sube una nueva versión y vuelve a enviarla a revisión.'
          : null;
      case 'DRAFT':
        return this.canUpload()
          ? 'Es un borrador. Cuando esté listo, envíalo a revisión.'
          : null;
      default:
        return null;
    }
  });

  ngOnInit(): void {
    if (!Number.isInteger(this.numericId) || this.numericId <= 0) {
      this.errorMessage.set('Identificador de documento no válido.');
      this.loading.set(false);
      return;
    }
    this.reload();
  }

  /** Recarga detalle, versiones e historial tras cualquier transición. */
  reload(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.conflict.set(false);
    this.documentService.getById(this.numericId).subscribe({
      next: (document) => {
        this.document.set(document);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.showError(error, 'No fue posible cargar el documento.');
        this.loading.set(false);
      },
    });

    this.documentService.versions(this.numericId).subscribe({
      next: (versions) => this.versions.set(versions),
      error: () => this.versions.set([]),
    });

    this.documentService.audit(this.numericId).subscribe({
      next: (entries) => this.audit.set(entries),
      error: () => this.audit.set([]),
    });
  }

  openSendDialog(): void {
    const document = this.document();
    if (!document) {
      return;
    }

    const data: SendToReviewDialogData = {
      documentId: document.id,
      title: document.title,
    };
    this.dialog
      .open<SendToReviewDialog, SendToReviewDialogData, SendToReviewDialogResult>(
        SendToReviewDialog,
        { data, width: '520px' },
      )
      .afterClosed()
      .subscribe((updated) => {
        if (updated) {
          this.reload();
        }
      });
  }

  /** Borrado lógico tras confirmación; el historial sigue consultable por id (HU-05). */
  deleteDocument(): void {
    const document = this.document();
    const id = document?.id;
    if (!document || id === undefined || !this.canDelete()) {
      return;
    }

    const data: ConfirmDialogData = {
      title: 'Eliminar documento',
      message:
        'El documento dejará de verse en la carpeta. El historial de auditoría se conserva.',
      confirmLabel: 'Eliminar',
      destructive: true,
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, ConfirmDialogResult>(
        ConfirmDialogComponent,
        { data, width: '480px' },
      )
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed !== true) {
          return;
        }
        this.documentService.delete(id).subscribe({
          next: () => {
            this.notifications.info('Documento eliminado correctamente.');
            void this.router.navigate(['/folders']);
          },
          error: (error: unknown) => {
            this.showError(error, 'No fue posible eliminar el documento.');
          },
        });
      });
  }

  onVersionFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    const lower = file.name.toLowerCase();
    if (!ALLOWED_FILE_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
      this.errorMessage.set('Solo se permiten archivos .pdf, .docx o .xlsx.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.errorMessage.set(`El archivo supera los ${this.maxSizeMb} MB.`);
      return;
    }

    const id = this.document()?.id;
    if (id === undefined || this.uploading()) {
      return;
    }

    this.errorMessage.set(null);
    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.documentService.uploadNewVersion(id, file).subscribe({
      next: (uploadEvent) => {
        if (
          uploadEvent.type === HttpEventType.UploadProgress &&
          uploadEvent.total !== undefined
        ) {
          this.uploadProgress.set(
            Math.min(
              100,
              Math.round((100 * uploadEvent.loaded) / uploadEvent.total),
            ),
          );
        } else if (uploadEvent.type === HttpEventType.Response) {
          this.uploadProgress.set(100);
          this.uploading.set(false);
          this.reload();
        }
      },
      error: (error: unknown) => {
        this.showError(error, 'No fue posible subir la nueva versión.');
        this.uploading.set(false);
        this.uploadProgress.set(null);
      },
    });
  }

  download(): void {
    const document = this.document();
    if (!document) {
      return;
    }
    this.documentService
      .download(document.id, document.currentVersion)
      .subscribe({ error: () => undefined });
  }

  statusLabel(status: DocumentStatus): string {
    return DOCUMENT_STATUS_LABELS[status];
  }

  private showError(error: unknown, fallback: string): void {
    this.errorMessage.set(problemMessage(error, fallback));
    this.conflict.set(isDocumentConflict(error));
  }
}
