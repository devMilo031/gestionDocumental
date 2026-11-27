import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogModule,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { UserSummary } from '../../core/models/user.model';
import { UserService } from '../admin/user.service';
import { DocumentResponse } from './document.model';
import { DocumentService } from './document.service';

export interface SendToReviewDialogData {
  documentId: number;
  title: string;
}

export type SendToReviewDialogResult = DocumentResponse | undefined;

type ReviewerOption = UserSummary & { active?: boolean };

/** Envío a revisión: solo revisores activos `ROLE_APPROVER` (HU-03 3a). */
@Component({
  selector: 'app-send-to-review-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h2 mat-dialog-title>Enviar a revisión</h2>

      <mat-dialog-content>
        <p class="document-title">{{ data.title }}</p>

        @if (errorMessage(); as message) {
          <p class="dialog-error" role="alert">{{ message }}</p>
        }

        @if (loading()) {
          <p class="hint">Cargando revisores…</p>
        } @else if (noReviewers()) {
          <p class="dialog-alert" role="alert">
            No hay revisores disponibles. Un administrador debe crear y activar un
            usuario de Revisión y Aprobación antes de continuar.
          </p>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Revisor asignado</mat-label>
            <mat-select formControlName="reviewerId">
              @for (reviewer of reviewers(); track reviewer.id) {
                <mat-option [value]="reviewer.id">
                  {{ reviewer.fullName }} · {{ reviewer.email }}
                </mat-option>
              }
            </mat-select>
            @if (form.controls.reviewerId.hasError('required')) {
              <mat-error>Selecciona un revisor.</mat-error>
            }
          </mat-form-field>
        }

        <mat-form-field appearance="outline">
          <mat-label>Nota (opcional)</mat-label>
          <textarea
            matInput
            formControlName="note"
            rows="3"
            maxlength="500"
          ></textarea>
          <mat-hint align="end">{{ form.controls.note.value.length }}/500</mat-hint>
          @if (noteError(); as error) {
            <mat-error>{{ error }}</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="cancel()">Cancelar</button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="saving() || loading() || noReviewers() || form.invalid"
        >
          Confirmar
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }

    .document-title {
      margin-top: 0;
      font-weight: 600;
    }

    .hint {
      opacity: 0.7;
    }

    .dialog-error,
    .dialog-alert {
      margin: 0 0 1rem;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class SendToReviewDialog implements OnInit {
  private readonly data = inject<SendToReviewDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<
    MatDialogRef<SendToReviewDialog, SendToReviewDialogResult>
  >(MatDialogRef);
  private readonly userService = inject(UserService);
  private readonly documentService = inject(DocumentService);

  readonly form = new FormGroup({
    reviewerId: new FormControl<number | null>(null, Validators.required),
    note: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
  });

  readonly reviewers = signal<ReviewerOption[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly noReviewers = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadReviewers();
  }

  noteError(): string | null {
    const control = this.form.controls.note;
    if (!control.touched && !control.dirty) {
      return null;
    }
    return control.hasError('maxlength')
      ? 'La nota no puede superar los 500 caracteres.'
      : null;
  }

  submit(): void {
    if (this.form.invalid || this.noReviewers() || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    const note = this.form.controls.note.value.trim();
    this.documentService
      .sendToReview(this.data.documentId, {
        reviewerId: this.form.controls.reviewerId.value!,
        ...(note ? { note } : {}),
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.dialogRef.close(updated);
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private loadReviewers(): void {
    this.loading.set(true);
    this.userService.listReviewers().subscribe({
      next: (users) => {
        const options = (users as ReviewerOption[]).filter(
          (user) => user.role === 'ROLE_APPROVER' && user.active !== false,
        );
        this.reviewers.set(options);
        this.noReviewers.set(options.length === 0);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          detailOf(error) ?? 'No fue posible cargar los revisores.',
        );
        this.noReviewers.set(true);
        this.loading.set(false);
      },
    });
  }

  private fail(error: unknown): void {
    this.errorMessage.set(
      detailOf(error) ?? 'No fue posible enviar el documento a revisión.',
    );
    this.saving.set(false);
  }
}

function detailOf(error: unknown): string | null {
  const problem = (error as HttpErrorResponse | null)?.error as
    | ProblemDetail
    | undefined;
  return problem?.detail ?? null;
}
