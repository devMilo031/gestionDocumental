import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Role } from './core/models/role.model';
import { AuthService } from './core/services/auth.service';

/** Comprobación de rutas de la tarea 4.5 con el router real de la aplicación. */
describe('app.routes (verificación Fase 0)', () => {
  let authenticated: boolean;
  let currentRole: Role | null;

  beforeEach(() => {
    authenticated = false;
    currentRole = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => authenticated,
            currentUser: () =>
              currentRole ? { id: 1, fullName: 'Usuario', email: 'u@x.com', role: currentRole } : null,
            hasAnyRole: (allowed: readonly Role[]) =>
              currentRole !== null && allowed.includes(currentRole),
            logout: () => undefined,
          },
        },
      ],
    });
  });

  it('redirige una ruta protegida a /login con returnUrl', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/folders');

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Ffolders');
  });

  it('responde /forbidden sin sesión', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/forbidden');

    expect(TestBed.inject(Router).url).toBe('/forbidden');
    expect(harness.routeNativeElement?.textContent).toContain('Acceso denegado');
  });

  it('redirige a /forbidden si el rol no puede acceder a /admin/users', async () => {
    authenticated = true;
    currentRole = 'ROLE_APPROVER';
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/admin/users');

    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });

  it('reserva /approvals para ROLE_APPROVER (el backend solo admite APPROVER)', async () => {
    authenticated = true;
    currentRole = 'ROLE_ADMIN';
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/approvals');

    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });

  it('reserva la auditoría global de /audit para ROLE_ADMIN', async () => {
    authenticated = true;
    currentRole = 'ROLE_APPROVER';
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/audit');

    expect(TestBed.inject(Router).url).toBe('/forbidden');
  });
});
