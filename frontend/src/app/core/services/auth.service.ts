import { Injectable, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse } from '../models/auth.model';
import { Role } from '../models/role.model';
import { User } from '../models/user.model';
import { TokenService } from './token.service';

/** Sesión JWT del cliente: token en sessionStorage + usuario expuesto como signal. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenService = inject(TokenService);

  readonly token = this.tokenService.token;
  readonly currentUser: () => User | null = this.tokenService.user;
  readonly isAuthenticated = computed(() => this.tokenService.hasToken());

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>('/api/auth/login', credentials)
      .pipe(tap((response) => this.setSession(response)));
  }

  setSession(response: LoginResponse): void {
    this.tokenService.setToken(response.accessToken);
    this.tokenService.setUser(response.user);
  }

  /** Limpia la sesión sin navegar; lo usa el interceptor ante un 401. */
  clearSession(): void {
    this.tokenService.clear();
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  hasRole(role: Role): boolean {
    return this.currentUser()?.role === role;
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    const currentRole = this.currentUser()?.role;
    return currentRole !== undefined && roles.includes(currentRole);
  }
}
