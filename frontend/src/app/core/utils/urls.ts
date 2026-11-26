export const LOGIN_ENDPOINT = '/api/auth/login';

/**
 * True para la ruta de login, tanto en llamadas relativas (`/api/auth/login`)
 * como en URLs absolutas. Se usa para excluirla del header Bearer y de la
 * redirección 401, evitando bucles.
 */
export function isLoginEndpoint(url: string): boolean {
  return (
    url === LOGIN_ENDPOINT ||
    url.startsWith(`${LOGIN_ENDPOINT}?`) ||
    url.endsWith(LOGIN_ENDPOINT)
  );
}
