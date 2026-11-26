import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserResponse } from '../../core/models/user.model';
import { UserService } from './user.service';

const created: UserResponse = {
  id: 9,
  fullName: 'Ana Administradora',
  email: 'ana@example.com',
  role: 'ROLE_ADMIN',
  active: true,
  createdAt: '2026-11-25T10:00:00Z',
};

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista usuarios', () => {
    service.list().subscribe((users) => expect(users).toEqual([created]));

    const request = httpMock.expectOne('/api/users');
    expect(request.request.method).toBe('GET');
    request.flush([created]);
  });

  it('crea usuarios con el cuerpo esperado', () => {
    service
      .create({
        fullName: created.fullName,
        email: created.email,
        password: 'Admin12345!',
        role: 'ROLE_ADMIN',
      })
      .subscribe((user) => expect(user).toEqual(created));

    const request = httpMock.expectOne('/api/users');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      fullName: created.fullName,
      email: created.email,
      password: 'Admin12345!',
      role: 'ROLE_ADMIN',
    });
    request.flush(created);
  });

  it('cambia el rol y el estado con PATCH', () => {
    service
      .updateRole(9, 'ROLE_UPLOADER')
      .subscribe((user) => expect(user.role).toBe('ROLE_UPLOADER'));
    const roleRequest = httpMock.expectOne('/api/users/9');
    expect(roleRequest.request.method).toBe('PATCH');
    expect(roleRequest.request.body).toEqual({ role: 'ROLE_UPLOADER' });
    roleRequest.flush({ ...created, role: 'ROLE_UPLOADER' });

    service.setActive(9, false).subscribe((user) => expect(user.active).toBe(false));
    const activeRequest = httpMock.expectOne('/api/users/9');
    expect(activeRequest.request.body).toEqual({ active: false });
    activeRequest.flush({ ...created, active: false });
  });

  it('lista revisores activos', () => {
    service.listReviewers().subscribe();

    const request = httpMock.expectOne('/api/users/reviewers');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });
});
