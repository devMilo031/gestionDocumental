import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { UserResponse } from '../../core/models/user.model';
import { UserFormDialog, UserFormDialogData } from './user-form.dialog';
import { UserService } from './user.service';

const user: UserResponse = {
  id: 9,
  fullName: 'Ana Administradora',
  email: 'ana@example.com',
  role: 'ROLE_ADMIN',
  active: true,
  createdAt: '2026-11-25T10:00:00Z',
};

describe('UserFormDialog', () => {
  let close: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;
  let updateRole: ReturnType<typeof vi.fn>;

  function setup(data: UserFormDialogData, userService?: Partial<UserService>): UserFormDialog {
    close = vi.fn();
    create = vi.fn(() => of(user));
    updateRole = vi.fn(() => of({ ...user, role: 'ROLE_UPLOADER' }));

    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
        {
          provide: UserService,
          useValue: { create, updateRole, ...userService },
        },
      ],
    });

    return TestBed.runInInjectionContext(() => new UserFormDialog());
  }

  it('crea un usuario con los datos del formulario y cierra el diálogo', () => {
    const dialog = setup({ mode: 'create' });
    dialog.form.setValue({
      fullName: 'Ana Administradora',
      email: 'ana@example.com',
      password: 'Admin12345!',
      role: 'ROLE_ADMIN',
    });

    dialog.submit();

    expect(create).toHaveBeenCalledWith({
      fullName: 'Ana Administradora',
      email: 'ana@example.com',
      password: 'Admin12345!',
      role: 'ROLE_ADMIN',
    });
    expect(close).toHaveBeenCalledWith(user);
  });

  it('no envía una contraseña de menos de 8 caracteres', () => {
    const dialog = setup({ mode: 'create' });
    dialog.form.patchValue({
      fullName: 'Ana Administradora',
      email: 'ana@example.com',
      password: 'corta',
    });

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.passwordError()).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('muestra el conflicto de correo duplicado sin cerrar', () => {
    const conflict = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              code: 'USER_EMAIL_TAKEN',
              detail: 'El correo ya se encuentra en uso',
            },
          }),
      );
    const dialog = setup({ mode: 'create' }, { create: vi.fn(conflict) });
    dialog.form.setValue({
      fullName: 'Ana Administradora',
      email: 'ana@example.com',
      password: 'Admin12345!',
      role: 'ROLE_ADMIN',
    });

    dialog.submit();

    expect(dialog.errorMessage()).toBe('El correo ya se encuentra en uso');
    expect(close).not.toHaveBeenCalled();
  });

  it('en edición oculta la contraseña y solo cambia el rol', () => {
    const dialog = setup({ mode: 'edit', user });

    expect(dialog.isEdit).toBe(true);
    expect(dialog.editingUser).toEqual(user);
    expect(dialog.form.controls.password.validator).toBeNull();

    dialog.form.controls.role.setValue('ROLE_UPLOADER');
    dialog.submit();

    expect(create).not.toHaveBeenCalled();
    expect(updateRole).toHaveBeenCalledWith(9, 'ROLE_UPLOADER');
    expect(close).toHaveBeenCalledWith({ ...user, role: 'ROLE_UPLOADER' });
  });
});
