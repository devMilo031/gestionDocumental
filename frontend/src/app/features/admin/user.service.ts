import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Role } from '../../core/models/role.model';
import {
  CreateUserRequest,
  UpdateUserRequest,
  UserResponse,
  UserSummary,
} from '../../core/models/user.model';

/** Cliente de los endpoints de administración de usuarios (HU-07). */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  list(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>('/api/users');
  }

  create(request: CreateUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>('/api/users', request);
  }

  updateRole(id: number, role: Role): Observable<UserResponse> {
    return this.patch(id, { role });
  }

  setActive(id: number, active: boolean): Observable<UserResponse> {
    return this.patch(id, { active });
  }

  /** Revisores activos; se reutilizará en la Fase 3. */
  listReviewers(): Observable<UserSummary[]> {
    return this.http.get<UserSummary[]>('/api/users/reviewers');
  }

  private patch(id: number, changes: UpdateUserRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`/api/users/${id}`, changes);
  }
}
