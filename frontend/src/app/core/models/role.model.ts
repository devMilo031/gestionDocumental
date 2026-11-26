/** Roles exactos usados en BD, JWT y Spring Security (ver PLAN_IMPLEMENTACION.md). */
export type Role = 'ROLE_ADMIN' | 'ROLE_UPLOADER' | 'ROLE_APPROVER';

/** Etiqueta visible en la UI. "Revisión y Aprobación" es solo el nombre de negocio de ROLE_APPROVER. */
export const ROLE_LABELS: Record<Role, string> = {
  ROLE_ADMIN: 'Administrador',
  ROLE_UPLOADER: 'Cargue y Organización',
  ROLE_APPROVER: 'Revisión y Aprobación',
};

/** Destino inicial tras el login (HU-01). */
export const ROLE_HOME: Record<Role, string> = {
  ROLE_ADMIN: '/admin/users',
  ROLE_UPLOADER: '/folders',
  ROLE_APPROVER: '/approvals',
};

/** Prefijos de las rutas que cada rol puede abrir; espejo de app.routes.ts. */
export const ROLE_ALLOWED_PREFIXES: Record<Role, readonly string[]> = {
  ROLE_ADMIN: ['admin', 'folders', 'documents', 'approvals', 'audit'],
  ROLE_UPLOADER: ['folders', 'documents'],
  ROLE_APPROVER: ['approvals', 'audit'],
};

/**
 * Acepta un returnUrl solo si es una ruta interna permitida para el rol.
 * Rechaza URLs protocol-relativas (`//evil.com`) y barras invertidas.
 */
export function canAccessPath(role: Role, url: string): boolean {
  if (!url.startsWith('/') || url.startsWith('//') || url.includes('\\')) {
    return false;
  }

  const path = url.split(/[?#]/, 1)[0];
  if (path === '/') {
    return true;
  }

  const relative = path.slice(1).replace(/\/$/, '');
  return ROLE_ALLOWED_PREFIXES[role].some(
    (prefix) => relative === prefix || relative.startsWith(`${prefix}/`),
  );
}
