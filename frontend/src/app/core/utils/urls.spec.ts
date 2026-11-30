import { isLoginEndpoint, LOGIN_ENDPOINT } from './urls';

describe('isLoginEndpoint', () => {
  it('reconoce la ruta relativa y sus variantes con query', () => {
    expect(LOGIN_ENDPOINT).toBe('/api/auth/login');
    expect(isLoginEndpoint('/api/auth/login')).toBe(true);
    expect(isLoginEndpoint('/api/auth/login?returnUrl=%2Ffolders')).toBe(true);
  });

  it('reconoce URLs absolutas y excluye otras rutas de auth', () => {
    expect(isLoginEndpoint('https://api.local/api/auth/login')).toBe(true);
    expect(isLoginEndpoint('http://localhost:8080/api/auth/login')).toBe(true);
    expect(isLoginEndpoint('/api/auth/logout')).toBe(false);
    expect(isLoginEndpoint('/api/auth/me')).toBe(false);
    expect(isLoginEndpoint('/api/documents')).toBe(false);
  });
});
