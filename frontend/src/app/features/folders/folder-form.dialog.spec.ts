import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { FlatFolderNode, FolderResponse } from './folder.model';
import { FolderFormDialog, FolderFormDialogData } from './folder-form.dialog';
import { FolderService } from './folder.service';

const created: FolderResponse = {
  id: 3,
  name: 'Contratos',
  parentId: 2,
  path: '/1/2/3/',
  breadcrumbs: [],
};

const folders: FlatFolderNode[] = [
  { id: 1, name: 'Proyectos', depth: 0 },
  { id: 2, name: '2026', depth: 1 },
];

describe('FolderFormDialog', () => {
  let close: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;

  function configure(
    parentId: number | null,
    overrides: Partial<FolderService> = {},
  ): void {
    const data: FolderFormDialogData = { parentId, folders };
    close = vi.fn();
    create = vi.fn(() => of(created));

    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
        { provide: FolderService, useValue: { create, ...overrides } },
      ],
    });
  }

  function setup(
    parentId: number | null,
    overrides: Partial<FolderService> = {},
  ): FolderFormDialog {
    configure(parentId, overrides);
    return TestBed.runInInjectionContext(() => new FolderFormDialog());
  }

  async function renderedLocation(parentId: number | null): Promise<string> {
    configure(parentId);
    const fixture = TestBed.createComponent(FolderFormDialog);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const value = (fixture.nativeElement as HTMLElement).querySelector(
      '.mat-mdc-select-value',
    );
    return value?.textContent?.trim() ?? '';
  }

  it('exige un nombre no vacío', () => {
    const dialog = setup(null);
    dialog.form.controls.name.setValue('   ');

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.nameError()).toBe('El nombre de la carpeta es obligatorio.');
    expect(create).not.toHaveBeenCalled();
  });

  it('rechaza nombres de más de 120 caracteres', () => {
    const dialog = setup(null);
    dialog.form.controls.name.setValue('a'.repeat(121));

    dialog.submit();

    expect(dialog.form.invalid).toBe(true);
    expect(dialog.nameError()).toBe(
      'El nombre no puede superar los 120 caracteres.',
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('crea la carpeta en la ubicación preseleccionada y cierra', () => {
    const dialog = setup(2);
    dialog.form.controls.name.setValue('  Contratos  ');

    dialog.submit();

    expect(create).toHaveBeenCalledWith('Contratos', 2);
    expect(close).toHaveBeenCalledWith(created);
  });

  it.each([null, 1])(
    'crea la carpeta en la ubicación elegida (%s) y no en la actual',
    (parentId) => {
      const dialog = setup(2);
      dialog.form.setValue({ name: 'Contratos', parentId });

      dialog.submit();

      expect(create).toHaveBeenCalledWith('Contratos', parentId);
    },
  );

  it('muestra la carpeta actual como ubicación', async () => {
    expect(await renderedLocation(2)).toBe('2026');
  });

  it('muestra la raíz como ubicación cuando no hay carpeta actual', async () => {
    expect(await renderedLocation(null)).toBe('Inicio (raíz)');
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
    const dialog = setup(2, { create: vi.fn(conflict) });
    dialog.form.controls.name.setValue('Contratos');

    dialog.submit();

    expect(dialog.errorMessage()).toBe(
      'Ya existe una carpeta con este nombre en esta ubicación',
    );
    expect(dialog.saving()).toBe(false);
    expect(close).not.toHaveBeenCalled();
  });
});
