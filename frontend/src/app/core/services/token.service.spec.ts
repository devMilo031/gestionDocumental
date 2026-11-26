import { TestBed } from '@angular/core/testing';
import { User } from '../models/user.model';
import { TokenService } from './token.service';

const TOKEN_KEY = 'gestion-documental.access-token';
const USER_KEY = 'gestion-documental.user';

const user: User = {
  id: 1,
  fullName: 'Ana Administradora',
  email: 'ana@example.com',
  role: 'ROLE_ADMIN',
};

describe('TokenService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => sessionStorage.clear());

  it('starts without a session', () => {
    const service = TestBed.inject(TokenService);

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.hasToken()).toBe(false);
  });

  it('stores the token and user in sessionStorage and exposes them as signals', () => {
    const service = TestBed.inject(TokenService);

    service.setToken('jwt-de-prueba');
    service.setUser(user);

    expect(service.token()).toBe('jwt-de-prueba');
    expect(service.user()).toEqual(user);
    expect(service.hasToken()).toBe(true);
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('jwt-de-prueba');
    expect(JSON.parse(sessionStorage.getItem(USER_KEY) ?? 'null')).toEqual(user);
  });

  it('clears both values', () => {
    const service = TestBed.inject(TokenService);
    service.setToken('jwt-de-prueba');
    service.setUser(user);

    service.clear();

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(USER_KEY)).toBeNull();
  });

  it('restores a session written in a previous page load', () => {
    sessionStorage.setItem(TOKEN_KEY, 'jwt-previo');
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));

    const service = new TokenService();

    expect(service.token()).toBe('jwt-previo');
    expect(service.user()).toEqual(user);
  });
});
