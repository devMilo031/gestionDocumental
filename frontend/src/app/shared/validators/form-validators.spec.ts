import { FormControl } from '@angular/forms';
import {
  VALIDATION_MESSAGES,
  emailPattern,
  minPasswordLength,
  validationMessage,
} from './form-validators';

describe('form-validators', () => {
  it('centraliza el patrón de correo y la longitud mínima de contraseña', () => {
    expect(emailPattern.test('ana@example.com')).toBe(true);
    expect(emailPattern.test('ana@@example')).toBe(false);
    expect(minPasswordLength).toBe(8);
  });

  it('no muestra mensajes mientras el control no se ha tocado', () => {
    expect(validationMessage(new FormControl('', { nonNullable: true }))).toBeNull();
  });

  it('prioriza required y traduce email, minlength y maxlength', () => {
    const control = new FormControl('', { nonNullable: true });
    control.markAsTouched();

    control.setErrors({ required: true });
    expect(validationMessage(control)).toBe(VALIDATION_MESSAGES.required);

    control.setErrors({ email: true });
    expect(validationMessage(control)).toBe(VALIDATION_MESSAGES.email);

    control.setErrors({ minlength: { requiredLength: minPasswordLength } });
    expect(validationMessage(control)).toBe(VALIDATION_MESSAGES.minPassword);

    control.setErrors({ maxlength: { requiredLength: 150 } });
    expect(validationMessage(control)).toBe(VALIDATION_MESSAGES.maxFullName);
  });
});
