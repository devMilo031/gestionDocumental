import { User } from './user.model';

/** Contratos de /api/auth/login (Fase 1, sección 5.2). */
export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}
