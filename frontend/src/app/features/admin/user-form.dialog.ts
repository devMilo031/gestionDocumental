import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { ROLE_LABELS, Role } from '../../core/models/role.model';
import {
  CreateUserRequest,
  UserResponse,
} from '../../core/models/user.model';
import {
  emailValidators,
  passwordValidators,
  validationMessage,
} from '../../shared/validators/form-validators';
import { UserService } from './user.service';

export type UserFormDialogData =
  | { mode: 'create' }
  | { mode: 'edit'; user: UserResponse };

export type UserFormDialogResult = UserResponse | undefined;

const ROLE_OPTIONS: readonly { value: Role; label: string }[] = (
  Object.keys(ROLE_LABELS) as Role[]
).map((value) => ({ value, label: ROLE_LABELS[value] }));

/** Alta y edición de usuarios (HU-07). En edición solo cambia el rol. */
@Component({
  selector: 'app-user-form-dialog',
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
      <h2 mat-dialog-title>
        {{ isEdit ? 'Editar usuario' : 'Nuevo usuario' }}
      </h2>

      <mat-dialog-content>
        @if (errorMessage(); as message) {
          <p class="dialog-error" role="alert">{{ message }}</p>
        }

        @if (editingUser; as user) {
          <p class="readonly-user">
            <strong>{{ user.fullName }}</strong><br />
            {{ user.email }}
          </p>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Nombre completo</mat-label>
            <input matInput formControlName="fullName" autocomplete="name" />
            @if (fullNameError(); as error) {
              <mat-error>{{ error }}</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Correo electrónico</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (emailError(); as error) {
              <mat-error>{{ error }}</mat-error>
            }
          </mat-form-field>
        }

        <mat-form-field appearance="outline">
          <mat-label>Rol</mat-label>
          <mat-select formControlName="role">
            @for (option of roleOptions; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (!isEdit) {
          <mat-form-field appearance="outline">
            <mat-label>Contraseña inicial</mat-label>
            <input
              matInput
              type="password"
              formControlName="password"
              autocomplete="new-password"
            />
            @if (passwordError(); as error) {
              <mat-error>{{ error }}</mat-error>
            }
          </mat-form-field>
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="cancel()">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          Guardar
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }

    .readonly-user,
    .dialog-error {
      margin: 0 0 1rem;
    }

    .dialog-error {
      padding: 0.75rem 1rem;
      border-radius: 8px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class UserFormDialog {
  private readonly dialogData = inject<UserFormDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<
    MatDialogRef<UserFormDialog, UserFormDialogResult>
  >(MatDialogRef);
  private readonly userService = inject(UserService);

  readonly isEdit = this.dialogData.mode === 'edit';
  readonly editingUser = this.dialogData.mode === 'edit' ? this.dialogData.user : undefined;
  readonly roleOptions = ROLE_OPTIONS;

  readonly form = new FormGroup({
    fullName: new FormControl(this.editingUser?.fullName ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    email: new FormControl(this.editingUser?.email ?? '', {
      nonNullable: true,
      validators: emailValidators,
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: this.isEdit ? [] : passwordValidators,
    }),
    role: new FormControl<Role>(this.editingUser?.role ?? 'ROLE_UPLOADER', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  fullNameError(): string | null {
    return validationMessage(this.form.controls.fullName);
  }

  emailError(): string | null {
    return validationMessage(this.form.controls.email);
  }

  passwordError(): string | null {
    return validationMessage(this.form.controls.password);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    if (this.dialogData.mode === 'edit') {
      this.userService
        .updateRole(this.dialogData.user.id, this.form.controls.role.value)
        .subscribe({
          next: (updated) => this.finish(updated),
          error: (error: HttpErrorResponse) => this.fail(error),
        });
      return;
    }

    const { fullName, email, password, role } = this.form.getRawValue();
    const request: CreateUserRequest = { fullName, email, password, role };
    this.userService.create(request).subscribe({
      next: (created) => this.finish(created),
      error: (error: HttpErrorResponse) => this.fail(error),
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private finish(user: UserResponse): void {
    this.saving.set(false);
    this.dialogRef.close(user);
  }

  private fail(error: HttpErrorResponse): void {
    const problem = error.error as ProblemDetail | null;
    this.errorMessage.set(
      problem?.code === 'USER_EMAIL_TAKEN'
        ? 'El correo ya se encuentra en uso'
        : (problem?.detail ?? 'No fue posible guardar el usuario.'),
    );
    this.saving.set(false);
  }
}
