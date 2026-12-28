import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { Role } from '../models/role.model';
import { AuthService } from '../services/auth.service';
import { HANDSET_QUERY, MainLayoutComponent } from './main-layout.component';

describe('MainLayoutComponent (menú por rol)', () => {
  let role: WritableSignal<Role | null>;
  let component: MainLayoutComponent;

  beforeEach(() => {
    role = signal<Role | null>(null);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: () =>
              role()
                ? {
                    id: 1,
                    fullName: 'Usuario',
                    email: 'u@example.com',
                    role: role(),
                  }
                : null,
            hasAnyRole: (allowed: readonly Role[]) => {
              const current = role();
              return current !== null && allowed.includes(current);
            },
            logout: () => undefined,
          },
        },
      ],
    });
    component = TestBed.runInInjectionContext(() => new MainLayoutComponent());
  });

  function menuFor(value: Role | null): string[] {
    role.set(value);
    return component.menuItems().map((item) => item.label);
  }

  it('muestra Usuarios solo al administrador', () => {
    expect(menuFor('ROLE_ADMIN')).toContain('Usuarios');
    expect(menuFor('ROLE_UPLOADER')).not.toContain('Usuarios');
    expect(menuFor('ROLE_APPROVER')).not.toContain('Usuarios');
  });

  it('muestra Revisión y Aprobación solo al revisor asignado (APPROVER)', () => {
    expect(menuFor('ROLE_APPROVER')).toContain('Revisión y Aprobación');
    expect(menuFor('ROLE_ADMIN')).not.toContain('Revisión y Aprobación');
    expect(menuFor('ROLE_UPLOADER')).not.toContain('Revisión y Aprobación');
  });

  it('muestra Auditoría solo al administrador', () => {
    expect(menuFor('ROLE_ADMIN')).toContain('Auditoría');
    expect(menuFor('ROLE_APPROVER')).not.toContain('Auditoría');
    expect(menuFor('ROLE_UPLOADER')).not.toContain('Auditoría');
  });
});

describe('MainLayoutComponent (responsive)', () => {
  let breakpoint: BehaviorSubject<BreakpointState>;
  let component: MainLayoutComponent;

  beforeEach(() => {
    breakpoint = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: () => null,
            hasAnyRole: () => false,
            logout: () => undefined,
          },
        },
        {
          provide: BreakpointObserver,
          useValue: { observe: (query: string) => (query === HANDSET_QUERY ? breakpoint : of()) },
        },
      ],
    });
    component = TestBed.runInInjectionContext(() => new MainLayoutComponent());
  });

  it('detecta el ancho de móvil (≤ 767 px)', () => {
    expect(component.isHandset()).toBe(false);

    breakpoint.next({ matches: true, breakpoints: {} });

    expect(component.isHandset()).toBe(true);
  });

  it('cierra el menú al navegar solo en móvil', () => {
    const sidenav = { close: vi.fn().mockResolvedValue('close') };

    component.onNavigate(sidenav);
    expect(sidenav.close).not.toHaveBeenCalled();

    breakpoint.next({ matches: true, breakpoints: {} });
    component.onNavigate(sidenav);
    expect(sidenav.close).toHaveBeenCalledTimes(1);
  });
});
