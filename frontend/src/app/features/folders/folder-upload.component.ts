import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
} from '../documents/document.model';
import { DocumentService } from '../documents/document.service';

export function hasAllowedExtension(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ALLOWED_FILE_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

/** Carga múltiple con validación local y barra de progreso (HU-06). */
@Component({
  selector: 'app-folder-upload',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    ErrorAlertComponent,
  ],
  template: `
    <div
      class="upload"
      (dragover)="onDragOver($event)"
      (drop)="onDrop($event)"
    >
      <input
        #fileInput
        type="file"
        multiple
        hidden
        [attr.accept]="acceptedExtensions"
        (change)="onFileInputChange($event)"
      />
      <button
        mat-stroked-button
        type="button"
        [disabled]="uploading() || folderId === null"
        (click)="fileInput.click()"
      >
        <mat-icon>upload_file</mat-icon>
        Subir documentos
      </button>
      <span class="hint">PDF, DOCX o XLSX · máx. {{ maxSizeMb }} MB</span>
      @if (folderId === null) {
        <span class="hint">Selecciona una carpeta para poder subir archivos.</span>
      }

      @if (files().length > 0) {
        <span class="selected">
          {{ files().length }}
          {{ files().length === 1 ? 'archivo seleccionado' : 'archivos seleccionados' }}
        </span>
        <button
          mat-flat-button
          type="button"
          [disabled]="uploading()"
          (click)="upload()"
        >
          Subir
        </button>
      }

      @if (uploading() || progress() !== null) {
        <mat-progress-bar mode="determinate" [value]="progress() ?? 0" />
      }

      <app-error-alert [message]="errorMessage()" />
    </div>
  `,
  styles: `
    .upload {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      margin-bottom: 1rem;
      border: 1px dashed var(--mat-sys-outline-variant);
      border-radius: 12px;
    }

    .hint,
    .selected {
      color: var(--mat-sys-on-surface-variant);
    }

    mat-progress-bar {
      flex: 1 1 100%;
    }

    /* Sin mensaje no debe ocupar una fila vacía. */
    app-error-alert:not(:empty) {
      flex: 1 1 100%;
    }
  `,
})
export class FolderUploadComponent {
  private readonly documentService = inject(DocumentService);

  /** null = raíz; el backend exige una carpeta destino. */
  @Input() folderId: number | null = null;
  @Output() readonly uploaded = new EventEmitter<void>();

  readonly acceptedExtensions = ALLOWED_FILE_EXTENSIONS.join(',');
  readonly maxSizeMb = MAX_FILE_SIZE_BYTES / (1024 * 1024);

  readonly files = signal<File[]>([]);
  readonly progress = signal<number | null>(null);
  readonly uploading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.selectFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  /** Valida extensiones y tamaño con los mismos límites que el backend. */
  selectFiles(files: File[]): void {
    this.errorMessage.set(null);
    if (files.length === 0) {
      return;
    }

    if (files.some((file) => !hasAllowedExtension(file.name))) {
      this.files.set([]);
      this.errorMessage.set('Solo se permiten archivos .pdf, .docx o .xlsx.');
      return;
    }

    const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE_BYTES);
    if (tooLarge) {
      this.files.set([]);
      this.errorMessage.set(`El archivo ${tooLarge.name} supera los ${this.maxSizeMb} MB.`);
      return;
    }

    this.files.set(files);
  }

  upload(): void {
    const folderId = this.folderId;
    const selected = this.files();
    if (folderId === null || selected.length === 0 || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.progress.set(0);
    this.errorMessage.set(null);

    this.documentService.upload(folderId, selected).subscribe({
      next: (event) => {
        if (
          event.type === HttpEventType.UploadProgress &&
          event.total !== undefined
        ) {
          this.progress.set(
            Math.min(100, Math.round((100 * event.loaded) / event.total)),
          );
        } else if (event.type === HttpEventType.Response) {
          this.finish();
        }
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private finish(): void {
    this.progress.set(null);
    this.uploading.set(false);
    this.files.set([]);
    this.uploaded.emit();
  }

  private fail(error: unknown): void {
    const problem = (error as HttpErrorResponse | null)?.error as
      | ProblemDetail
      | undefined;
    this.errorMessage.set(
      problem?.code === 'FILE_TOO_LARGE'
        ? `El archivo supera el tamaño máximo de ${this.maxSizeMb} MB.`
        : problem?.code === 'FILE_INVALID_TYPE'
          ? 'Solo se permiten archivos .pdf, .docx o .xlsx.'
          : (problem?.detail ?? 'No fue posible subir los archivos.'),
    );
    this.progress.set(null);
    this.uploading.set(false);
  }
}
