import { Role } from './role.model';

/** Resumen de usuario devuelto por el backend (nunca incluye password_hash). */
export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  active?: boolean;
}

/** `/api/users/reviewers`: solo id, nombre, correo y rol. */
export type UserSummary = Pick<User, 'id' | 'fullName' | 'email' | 'role'>;

/** `/api/users`: añade estado y fecha de creación (ISO-8601). */
export interface UserResponse extends User {
  active: boolean;
  createdAt: string;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

export interface UpdateUserRequest {
  role?: Role;
  active?: boolean;
}
