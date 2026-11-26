import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { FolderResponse } from './folder.model';
import { FolderFormDialog, FolderFormDialogData } from './folder-form.dialog';
import { FolderService } from './folder.service';

const created: FolderResponse = {
  id: 3,
  name: 'Contratos',
  parentId: 2,
  path: '/1/2/3/',
  breadcrumbs: [],
};

describe('FolderFormDialog', () => {
  let close: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;

  function setup(
    data: FolderFormDialogData,
    overrides: Partial<FolderService> = {},
  ): FolderFormDialog {
    close = vi.fn();
    create = vi.fn(() => of(created));

    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
        { provide: FolderService, useValue: { create, ...overrides } },
      ],
    });

    return TestBed.runInInjectionContext(() => new FolderFormDialog());
  }

  it('exige un nombre no vacío', () => {
    const dialog = setup({ parentId: null });
    dialog.form.controls.name.setValue('   ');

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.nameError()).toBe('El nombre de la carpeta es obligatorio.');
    expect(create).not.toHaveBeenCalled();
  });

  it('rechaza nombres de más de 120 caracteres', () => {
    const dialog = setup({ parentId: null });
    dialog.form.controls.name.setValue('a'.repeat(121));

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.nameError()).toBe(
      'El nombre no puede superar los 120 caracteres.',
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('crea la carpeta con el parentId implícito y cierra', () => {
    const dialog = setup({ parentId: 2 });
    dialog.form.controls.name.setValue('  Contratos  ');

    dialog.submit();

    expect(create).toHaveBeenCalledWith('Contratos', 2);
    expect(close).toHaveBeenCalledWith(created);
  });

  it('muestra el duplicado 409 sin cerrar el diálogo', () => {
    const conflict = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              code: 'FOLDER_DUPLICATE_NAME',
              detail: 'Ya existe una carpeta con este nombre en esta ubicación',
            },
          }),
      );
    const dialog = setup({ parentId: 2 }, { create: vi.fn(conflict) });
    dialog.form.controls.name.setValue('Contratos');

    dialog.submit();

    expect(dialog.errorMessage()).toBe(
      'Ya existe una carpeta con este nombre en esta ubicación',
    );
    expect(dialog.saving()).toBe(false);
    expect(close).not.toHaveBeenCalled();
  });
});
