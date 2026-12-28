import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { ProblemDetail } from '../../../core/models/problem-detail.model';
import { Role, ROLE_HOME, canAccessPath } from '../../../core/models/role.model';
import { AuthService } from '../../../core/services/auth.service';
import { ErrorAlertComponent } from '../../../shared/components/error-alert.component';
import {
  emailValidators,
  validationMessage,
} from '../../../shared/validators/form-validators';

/** Mensajes para los códigos de error del login: qué pasó y qué hacer. */
const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  AUTH_ACCOUNT_DISABLED:
    'Tu cuenta está deshabilitada. Pide a un administrador que la active.',
  AUTH_ACCOUNT_LOCKED:
    'Tu cuenta está bloqueada temporalmente por varios intentos fallidos. Espera unos minutos e inténtalo de nuevo.',
};

/** HU-01: formulario reactivo, errores 401/403 y redirección según rol. */
@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    ErrorAlertComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly form = new FormGroup({
    identifier: new FormControl('', {
      nonNullable: true,
      validators: emailValidators,
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  identifierError(): string | null {
    return validationMessage(this.form.controls.identifier);
  }

  passwordError(): string | null {
    return validationMessage(this.form.controls.password);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        const role = this.authService.currentUser()?.role;
        void this.router.navigateByUrl(this.destinationFor(role));
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(this.messageForError(error));
      },
    });
  }

  /** Respeta un returnUrl solo si es interno y compatible con el rol. */
  private destinationFor(role: Role | undefined): string {
    const effectiveRole = role ?? 'ROLE_UPLOADER';
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    return returnUrl && canAccessPath(effectiveRole, returnUrl)
      ? returnUrl
      : ROLE_HOME[effectiveRole];
  }

  /** 401 siempre genérico, para no revelar si el correo existe. */
  private messageForError(error: HttpErrorResponse): string {
    if (error.status === 401) {
      return 'El correo o la contraseña no son correctos. Revísalos e inténtalo de nuevo.';
    }
    if (error.status === 0 || error.status >= 500) {
      return 'No pudimos conectar con el servidor. Inténtalo de nuevo en unos minutos.';
    }

    const problem = error.error as ProblemDetail | null;
    return (
      LOGIN_ERROR_MESSAGES[problem?.code ?? ''] ??
      problem?.detail ??
      'No fue posible iniciar sesión. Inténtalo de nuevo.'
    );
  }
}
