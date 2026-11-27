import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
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
import { ProblemDetail } from '../../core/models/problem-detail.model';
import { DocumentResponse } from '../documents/document.model';
import { DocumentService } from '../documents/document.service';
import { ApprovalService } from './approval.service';

export interface ReviewDecisionDialogData {
  document: DocumentResponse;
}

export type ReviewDecisionDialogResult = 'APPROVED' | 'RETURNED' | undefined;

/** Dictamen del revisor: comentario opcional al aprobar, obligatorio al devolver. */
@Component({
  selector: 'app-review-decision',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <form [formGroup]="form" novalidate>
      <h2 mat-dialog-title>Revisar documento</h2>

      <mat-dialog-content>
      <p class="document-title">
        {{ data.document.title }} · v{{ data.document.currentVersion }}
      </p>

      <button mat-stroked-button type="button" (click)="download()">
        Previsualizar / descargar
      </button>

      @if (errorMessage(); as message) {
        <p class="decision-error" role="alert">{{ message }}</p>
      }

      <mat-form-field appearance="outline">
        <mat-label>Comentario</mat-label>
        <textarea
          matInput
          formControlName="comment"
          rows="5"
          maxlength="2000"
        ></textarea>
        <mat-hint align="end">
          {{ form.controls.comment.value.length }}/2000
        </mat-hint>
        @if (form.controls.comment.hasError('maxlength')) {
          <mat-error>El comentario no puede superar los 2000 caracteres.</mat-error>
        }
      </mat-form-field>

      @if (commentRequired()) {
        <p class="decision-error" role="alert">
          El motivo de la devolución es obligatorio
        </p>
      }

      <p class="hint">
        Aprobar confirma la versión actual; devolver solicita cambios al cargador.
      </p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="cancel()">Cancelar</button>
      <button
        mat-stroked-button
        type="button"
        [disabled]="saving()"
        (click)="returnForChanges()"
      >
        Devolver con cambios
      </button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        [disabled]="saving()"
        (click)="approve()"
      >
        Aprobar
      </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
      margin-top: 1rem;
    }

    .document-title {
      font-weight: 600;
    }

    .hint {
      margin-bottom: 0;
      opacity: 0.75;
    }

    .decision-error {
      margin: 0.75rem 0 0;
      padding: 0.6rem 0.8rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class ReviewDecisionComponent {
  private readonly data = inject<ReviewDecisionDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<
    MatDialogRef<ReviewDecisionComponent, ReviewDecisionDialogResult>
  >(MatDialogRef);
  private readonly approvalService = inject(ApprovalService);
  private readonly documentService = inject(DocumentService);

  /** El required se activa solo cuando se intenta devolver (HU-04 escenario 3). */
  private readonly returnRequired = signal(false);

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = new FormGroup({
    comment: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.maxLength(2000),
        (control: AbstractControl): ValidationErrors | null =>
          this.returnRequired() && control.value.trim().length === 0
            ? { required: true }
            : null,
      ],
    }),
  });

  commentRequired(): boolean {
    return (
      this.returnRequired() && this.form.controls.comment.hasError('required')
    );
  }

  approve(): void {
    this.returnRequired.set(false);
    this.form.controls.comment.updateValueAndValidity();
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.approvalService
      .approve(this.data.document.id, this.form.controls.comment.value)
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.dialogRef.close('APPROVED');
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  returnForChanges(): void {
    this.returnRequired.set(true);
    this.form.controls.comment.updateValueAndValidity();
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.approvalService
      .returnForChanges(
        this.data.document.id,
        this.form.controls.comment.value,
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.dialogRef.close('RETURNED');
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  download(): void {
    this.documentService
      .download(this.data.document.id, this.data.document.currentVersion)
      .subscribe({ error: () => undefined });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private fail(error: unknown): void {
    const problem = (error as HttpErrorResponse | null)?.error as
      | ProblemDetail
      | undefined;
    this.errorMessage.set(
      problem?.detail ?? 'No fue posible registrar la decisión.',
    );
    this.saving.set(false);
  }
}
