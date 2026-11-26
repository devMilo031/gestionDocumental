import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginResponse } from '../models/auth.model';
import { AuthService } from './auth.service';

const response: LoginResponse = {
  accessToken: 'jwt-de-prueba',
  tokenType: 'Bearer',
  expiresIn: 3600,
  user: {
    id: 7,
    fullName: 'Ana Administradora',
    email: 'ana@example.com',
    role: 'ROLE_ADMIN',
  },
};

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('logs in against /api/auth/login and stores the session', () => {
    service
      .login({ identifier: 'ana@example.com', password: 'secreto123' })
      .subscribe();

    const request = httpMock.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush(response);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()).toEqual(response.user);
    expect(service.hasRole('ROLE_ADMIN')).toBe(true);
    expect(service.hasRole('ROLE_UPLOADER')).toBe(false);
    expect(service.hasAnyRole(['ROLE_UPLOADER', 'ROLE_ADMIN'])).toBe(true);
  });

  it('clears the session on logout', () => {
    service.setSession(response);

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });
});
