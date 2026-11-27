import { DatePipe } from '@angular/common';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { AuthService } from '../../core/services/auth.service';
import {
  ALLOWED_FILE_EXTENSIONS,
  AUDIT_ACTION_LABELS,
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
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    DocumentVersionsComponent,
  ],
  templateUrl: './document-detail.component.html',
  styleUrl: './document-detail.component.scss',
})
export class DocumentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly documentService = inject(DocumentService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  readonly documentId = this.route.snapshot.paramMap.get('id');
  private readonly numericId = Number(this.documentId);

  readonly document = signal<DocumentDetailResponse | null>(null);
  readonly versions = signal<DocumentVersionResponse[]>([]);
  readonly audit = signal<AuditEntryResponse[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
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
  readonly locked = computed(
    () => this.status() === 'IN_REVIEW' || this.status() === 'APPROVED',
  );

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
    this.documentService.getById(this.numericId).subscribe({
      next: (document) => {
        this.document.set(document);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          detailOf(error) ?? 'No fue posible cargar el documento.',
        );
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
        this.errorMessage.set(
          detailOf(error) ?? 'No fue posible subir la nueva versión.',
        );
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

  auditLabel(actionType: string): string {
    return AUDIT_ACTION_LABELS[actionType] ?? actionType;
  }

  metadataText(entry: AuditEntryResponse): string | null {
    for (const key of ['comment', 'note']) {
      const value = entry.metadata?.[key];
      if (typeof value === 'string' && value.trim().length > 0) {
        return value;
      }
    }
    return null;
  }
}

function detailOf(error: unknown): string | null {
  const problem = (error as HttpErrorResponse | null)?.error as
    | ProblemDetail
    | undefined;
  return problem?.detail ?? null;
}
