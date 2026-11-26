import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NotificationService } from '../services/notification.service';
import { TokenService } from '../services/token.service';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let tokens: TokenService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('adds the Bearer header to protected requests', () => {
    tokens.setToken('jwt-de-prueba');

    http.get('/api/documents').subscribe();
    const request = httpMock.expectOne('/api/documents');

    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer jwt-de-prueba',
    );
    request.flush({});
  });

  it('does not add the header to /api/auth/login', () => {
    tokens.setToken('jwt-de-prueba');

    http.post('/api/auth/login', {}).subscribe();
    const request = httpMock.expectOne('/api/auth/login');

    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });
});

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let tokens: TokenService;
  let notified: string | null;

  beforeEach(() => {
    sessionStorage.clear();
    notified = null;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: Router,
          useValue: { url: '/', navigate: () => Promise.resolve(true) },
        },
        {
          provide: NotificationService,
          useValue: {
            error: (message: string) => {
              notified = message;
            },
            info: () => undefined,
          },
        },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('clears the session on 401 from a protected endpoint', () => {
    tokens.setToken('jwt-de-prueba');

    http.get('/api/documents').subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/documents')
      .flush('', { status: 401, statusText: 'Unauthorized' });

    expect(tokens.token()).toBeNull();
    expect(notified).toBeNull();
  });

  it('does not clear the session on a failed login', () => {
    tokens.setToken('jwt-de-prueba');

    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/auth/login')
      .flush('', { status: 401, statusText: 'Unauthorized' });

    expect(tokens.token()).toBe('jwt-de-prueba');
    expect(notified).toBeNull();
  });

  it('notifies a generic message on 403', () => {
    http.get('/api/admin/users').subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/admin/users')
      .flush('', { status: 403, statusText: 'Forbidden' });

    expect(notified).toBe('No tienes permisos para realizar esta acción.');
  });

  it('leaves 403 on login to the component (no generic snackbar)', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    httpMock
      .expectOne('/api/auth/login')
      .flush('', { status: 403, statusText: 'Forbidden' });

    expect(notified).toBeNull();
  });

  it('publishes ProblemDetail.detail for the remaining errors', () => {
    http
      .post('/api/folders', {})
      .subscribe({ error: () => undefined });
    httpMock.expectOne('/api/folders').flush(
      { title: 'Conflicto', status: 409, detail: 'El nombre ya existe' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(notified).toBe('El nombre ya existe');
  });
});
