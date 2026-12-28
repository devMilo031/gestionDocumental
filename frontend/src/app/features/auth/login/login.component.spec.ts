import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LoginResponse } from '../../../core/models/auth.model';
import { Role } from '../../../core/models/role.model';
import { LoginComponent } from './login.component';

function loginResponse(role: Role): LoginResponse {
  return {
    accessToken: `jwt-${role}`,
    tokenType: 'Bearer',
    expiresIn: 3600,
    user: {
      id: 1,
      fullName: 'Usuario de prueba',
      email: 'usuario@example.com',
      role,
    },
  };
}

describe('LoginComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<LoginComponent>>;
  let component: LoginComponent;
  let httpMock: HttpTestingController;
  let navigateByUrl: ReturnType<typeof vi.fn>;

  async function configure(returnUrl: string | null = null): Promise<void> {
    sessionStorage.clear();
    navigateByUrl = vi.fn(() => Promise.resolve(true));
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: Router, useValue: { navigateByUrl } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}) },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('bloquea el envío con campos vacíos y marca los errores', async () => {
    await configure();

    component.submit();

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.identifier.touched).toBe(true);
    expect(component.form.controls.password.touched).toBe(true);
    expect(component.identifierError()).toBe('Este campo es obligatorio.');
    expect(navigateByUrl).not.toHaveBeenCalled();
    httpMock.expectNone('/api/auth/login');
  });

  it('valida el formato del correo antes de enviar', async () => {
    await configure();
    component.form.patchValue({ identifier: 'correo-invalido', password: 'secreto123' });

    component.submit();

    expect(component.form.invalid).toBe(true);
    expect(component.identifierError()).toBe('Introduce un correo electrónico válido.');
    httpMock.expectNone('/api/auth/login');
  });

  it('guarda la sesión y redirige a ADMIN a /admin/users', async () => {
    await configure();
    component.form.setValue({
      identifier: 'admin@gestiondocumental.local',
      password: 'Admin12345!',
    });

    component.submit();
    expect(component.submitting()).toBe(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();

    httpMock.expectOne('/api/auth/login').flush(loginResponse('ROLE_ADMIN'));

    expect(component.submitting()).toBe(false);
    expect(sessionStorage.getItem('gestion-documental.access-token')).toBe(
      'jwt-ROLE_ADMIN',
    );
    expect(navigateByUrl).toHaveBeenCalledWith('/admin/users');
  });

  it('redirige a UPLOADER y APPROVER a su destino por rol', async () => {
    await configure();

    component.form.setValue({ identifier: 'u@example.com', password: 'secreto123' });
    component.submit();
    httpMock.expectOne('/api/auth/login').flush(loginResponse('ROLE_UPLOADER'));

    component.form.setValue({ identifier: 'r@example.com', password: 'secreto123' });
    component.submit();
    httpMock.expectOne('/api/auth/login').flush(loginResponse('ROLE_APPROVER'));

    expect(navigateByUrl).toHaveBeenNthCalledWith(1, '/folders');
    expect(navigateByUrl).toHaveBeenNthCalledWith(2, '/approvals');
  });

  it('respeta un returnUrl interno permitido para el rol', async () => {
    await configure('/folders');
    component.form.setValue({ identifier: 'u@example.com', password: 'secreto123' });

    component.submit();
    httpMock.expectOne('/api/auth/login').flush(loginResponse('ROLE_UPLOADER'));

    expect(navigateByUrl).toHaveBeenCalledWith('/folders');
  });

  it('ignora un returnUrl de otro rol o externo', async () => {
    await configure('//evil.example.com');
    component.form.setValue({ identifier: 'u@example.com', password: 'secreto123' });

    component.submit();
    httpMock.expectOne('/api/auth/login').flush(loginResponse('ROLE_UPLOADER'));

    expect(navigateByUrl).toHaveBeenCalledWith('/folders');
  });

  it('muestra mensaje genérico ante 401', async () => {
    await configure();
    component.form.setValue({ identifier: 'u@example.com', password: 'mala' });

    component.submit();
    httpMock.expectOne('/api/auth/login').flush(
      { status: 401, detail: 'Credenciales inválidas' },
      { status: 401, statusText: 'Unauthorized' },
    );

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'El correo o la contraseña no son correctos.',
    );
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it.each([
    [403, 'AUTH_ACCOUNT_DISABLED', 'Tu cuenta está deshabilitada.'],
    [403, 'AUTH_ACCOUNT_LOCKED', 'Tu cuenta está bloqueada temporalmente'],
    [403, 'OTRO_CODIGO', 'Detalle del backend'],
    [500, 'INTERNAL_ERROR', 'No pudimos conectar con el servidor.'],
  ])('explica el error %i %s', async (status, code, expected) => {
    await configure();
    component.form.setValue({ identifier: 'u@example.com', password: 'secreto123' });

    component.submit();
    httpMock
      .expectOne('/api/auth/login')
      .flush({ status, code, detail: 'Detalle del backend' }, { status, statusText: 'Error' });

    expect(component.errorMessage()).toContain(expected);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
