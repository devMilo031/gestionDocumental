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
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { problemMessage } from '../../core/utils/problem-message';
import { ErrorAlertComponent } from '../../shared/components/error-alert.component';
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
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    ErrorAlertComponent,
  ],
  template: `
    <form [formGroup]="form" novalidate>
      @if (saving()) {
        <mat-progress-bar mode="indeterminate" aria-label="Guardando la decisión" />
      }
      <h2 mat-dialog-title>Revisar documento</h2>

      <mat-dialog-content>
        <app-error-alert [message]="errorMessage()" />

        <div class="document">
          <p class="document-title">
            {{ data.document.title }} · v{{ data.document.currentVersion }}
          </p>
          <button mat-stroked-button type="button" (click)="download()">
            <mat-icon>download</mat-icon>
            Previsualizar / descargar
          </button>
        </div>

        <p class="hint">
          Si apruebas, el comentario es opcional. Si lo devuelves, explica qué hay
          que corregir.
        </p>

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
          } @else if (commentRequired()) {
            <mat-error>El motivo de la devolución es obligatorio</mat-error>
          }
        </mat-form-field>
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
    }

    .document {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 1rem;
    }

    .document-title {
      margin: 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .hint {
      margin: 1rem 0;
    }

    mat-dialog-actions {
      gap: 0.5rem;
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
    this.errorMessage.set(
      problemMessage(error, 'No fue posible registrar la decisión.'),
    );
    this.saving.set(false);
  }
}
