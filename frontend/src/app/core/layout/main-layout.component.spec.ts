import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Role } from '../models/role.model';
import { AuthService } from '../services/auth.service';
import { MainLayoutComponent } from './main-layout.component';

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
