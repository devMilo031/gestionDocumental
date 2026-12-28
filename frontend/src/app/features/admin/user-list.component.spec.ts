import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { NEVER, of, throwError } from 'rxjs';
import { UserResponse } from '../../core/models/user.model';
import { UserFormDialog } from './user-form.dialog';
import { UserListComponent } from './user-list.component';
import { UserService } from './user.service';

const user: UserResponse = {
  id: 9,
  fullName: 'Ana Administradora',
  email: 'ana@example.com',
  role: 'ROLE_ADMIN',
  active: true,
  createdAt: '2026-11-25T10:00:00Z',
};

describe('UserListComponent', () => {
  let list: ReturnType<typeof vi.fn>;
  let setActive: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;

  function setup(overrides: Partial<UserService> = {}): UserListComponent {
    list = vi.fn(() => of([user]));
    setActive = vi.fn(() => of({ ...user, active: false }));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));

    TestBed.configureTestingModule({
      providers: [
        { provide: UserService, useValue: { list, setActive, ...overrides } },
        { provide: MatDialog, useValue: { open } },
      ],
    });

    return TestBed.runInInjectionContext(() => new UserListComponent());
  }

  it('carga los usuarios en la tabla al iniciar', () => {
    const component = setup();

    component.ngOnInit();

    expect(list).toHaveBeenCalledOnce();
    expect(component.dataSource.data).toEqual([user]);
    expect(component.loading()).toBe(false);
  });

  it('abre el diálogo de alta y recarga tras guardar', () => {
    const component = setup();
    component.ngOnInit();
    open.mockReturnValue({ afterClosed: () => of({ ...user, id: 10 }) });

    component.openCreateDialog();

    expect(open).toHaveBeenCalledWith(UserFormDialog, {
      data: { mode: 'create' },
      width: '480px',
    });
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('abre el diálogo de edición con el usuario seleccionado', () => {
    const component = setup();
    component.ngOnInit();

    component.openEditDialog(user);

    expect(open).toHaveBeenCalledWith(UserFormDialog, {
      data: { mode: 'edit', user },
      width: '480px',
    });
  });

  it('actualiza el estado del usuario al cambiar el toggle', () => {
    const component = setup();
    component.ngOnInit();
    const event = {
      checked: false,
      source: { checked: false },
    } as unknown as MatSlideToggleChange;

    component.toggleActive(user, event);

    expect(setActive).toHaveBeenCalledWith(9, false);
    expect(component.dataSource.data[0].active).toBe(false);
  });

  it('revierte el toggle cuando el backend rechaza el cambio', () => {
    const conflict = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { detail: 'No tienes permisos para realizar esta operación' },
          }),
      );
    const component = setup({ setActive: vi.fn(conflict) });
    component.ngOnInit();
    const event = {
      checked: false,
      source: { checked: false },
    } as unknown as MatSlideToggleChange;

    component.toggleActive(user, event);

    expect(event.source.checked).toBe(true);
    expect(component.errorMessage()).toBe(
      'No tienes permisos para realizar esta operación',
    );
  });

  describe('en pantalla', () => {
    async function render(overrides: Partial<UserService> = {}): Promise<HTMLElement> {
      await TestBed.configureTestingModule({
        imports: [UserListComponent],
        providers: [
          provideNoopAnimations(),
          { provide: UserService, useValue: { list: () => of([user]), ...overrides } },
          { provide: MatDialog, useValue: { open: vi.fn() } },
        ],
      }).compileComponents();
      const fixture = TestBed.createComponent(UserListComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    }

    it('muestra estado con icono, acciones con nombre y paginador en español', async () => {
      const element = await render();

      expect(element.querySelector('.state')?.textContent).toContain('check_circle');
      expect(element.querySelector('.state')?.textContent).toContain('Activo');
      expect(
        element.querySelector('[aria-label="Cambiar el rol de Ana Administradora"]'),
      ).not.toBeNull();
      expect(
        element.querySelector('button[role="switch"]')?.getAttribute('aria-label'),
      ).toBe('Permitir el acceso a Ana Administradora');
      expect(element.querySelector('mat-paginator')?.textContent).toContain(
        'Registros por página:',
      );
    });

    it('distingue carga, lista vacía y error', async () => {
      const loading = await render({ list: () => NEVER });
      expect(loading.querySelector('mat-progress-bar')).not.toBeNull();
      expect(loading.querySelector('app-empty-state')).toBeNull();

      TestBed.resetTestingModule();
      const empty = await render({ list: () => of([]) });
      expect(empty.textContent).toContain('Aún no hay usuarios');

      TestBed.resetTestingModule();
      const failed = await render({
        list: () => throwError(() => new HttpErrorResponse({ status: 500 })),
      });
      expect(failed.textContent).toContain('No fue posible cargar los usuarios.');
      expect(failed.querySelector('app-empty-state')).toBeNull();
    });
  });
});
