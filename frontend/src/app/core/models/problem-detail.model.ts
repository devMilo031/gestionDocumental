/** Formato estándar de errores del backend (RFC 7807 / ProblemDetail). */
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  code?: string;
  errors?: Record<string, string>;
}
