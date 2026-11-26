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
import { FolderResponse } from './folder.model';
import { FolderService } from './folder.service';

export interface FolderFormDialogData {
  /** Carpeta actual; null = raíz. No se muestra como campo editable. */
  parentId: number | null;
}

export type FolderFormDialogResult = FolderResponse | undefined;

const notBlank: (control: AbstractControl) => ValidationErrors | null = (
  control,
) =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { required: true }
    : null;

/** Alta de carpeta en la raíz o dentro de la carpeta actual (HU-06). */
@Component({
  selector: 'app-folder-form-dialog',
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
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h2 mat-dialog-title>Nueva carpeta</h2>

      <mat-dialog-content>
        @if (errorMessage(); as message) {
          <p class="dialog-error" role="alert">{{ message }}</p>
        }

        <mat-form-field appearance="outline">
          <mat-label>Nombre de la carpeta</mat-label>
          <input matInput formControlName="name" autocomplete="off" />
          @if (nameError(); as error) {
            <mat-error>{{ error }}</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="cancel()">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          Crear
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }

    .dialog-error {
      margin: 0 0 1rem;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class FolderFormDialog {
  private readonly dialogData = inject<FolderFormDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<
    MatDialogRef<FolderFormDialog, FolderFormDialogResult>
  >(MatDialogRef);
  private readonly folderService = inject(FolderService);

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120), notBlank],
    }),
  });

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  nameError(): string | null {
    const control = this.form.controls.name;
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('required')) {
      return 'El nombre de la carpeta es obligatorio.';
    }
    if (control.hasError('maxlength')) {
      return 'El nombre no puede superar los 120 caracteres.';
    }
    return null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    const name = this.form.controls.name.value.trim();

    this.folderService.create(name, this.dialogData.parentId).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.dialogRef.close(created);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private fail(error: unknown): void {
    const problem = (error as HttpErrorResponse | null)?.error as
      | ProblemDetail
      | undefined;
    this.errorMessage.set(
      problem?.code === 'FOLDER_DUPLICATE_NAME'
        ? 'Ya existe una carpeta con este nombre en esta ubicación'
        : (problem?.detail ?? 'No fue posible crear la carpeta.'),
    );
    this.saving.set(false);
  }
}
