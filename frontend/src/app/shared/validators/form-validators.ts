import { AbstractControl, Validators } from '@angular/forms';

/** Validaciones y mensajes compartidos por el login y el panel de usuarios. */
export const minPasswordLength = 8;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const VALIDATION_MESSAGES = {
  required: 'Este campo es obligatorio.',
  email: 'Introduce un correo electrónico válido.',
  minPassword: `La contraseña debe tener al menos ${minPasswordLength} caracteres.`,
  maxFullName: 'El nombre no puede superar los 150 caracteres.',
  invalid: 'Revisa el valor introducido.',
} as const;

/** `Validators.email` + patrón propio: el backend usa `@Email` sobre el correo. */
export const emailValidators = [
  Validators.required,
  Validators.email,
  Validators.pattern(emailPattern),
];

export const passwordValidators = [
  Validators.required,
  Validators.minLength(minPasswordLength),
];

/** Primer mensaje visible para un control, respetando required/email/minlength. */
export function validationMessage(control: AbstractControl | null): string | null {
  if (!control || (!control.touched && !control.dirty)) {
    return null;
  }

  const errors = control.errors;
  if (!errors) {
    return null;
  }

  if (errors['required']) {
    return VALIDATION_MESSAGES.required;
  }
  if (errors['email'] || errors['pattern']) {
    return VALIDATION_MESSAGES.email;
  }
  if (errors['minlength']) {
    return VALIDATION_MESSAGES.minPassword;
  }
  if (errors['maxlength']) {
    return VALIDATION_MESSAGES.maxFullName;
  }
  return VALIDATION_MESSAGES.invalid;
}
