import { Injectable, computed, signal } from '@angular/core';
import { User } from '../models/user.model';

const TOKEN_KEY = 'gestion-documental.access-token';
const USER_KEY = 'gestion-documental.user';

/**
 * Único punto de acceso al JWT en sessionStorage. Expone signals para que
 * AuthService, guards y layout reaccionen sin leer directamente el storage.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly tokenState = signal<string | null>(sessionStorage.getItem(TOKEN_KEY));
  private readonly userState = signal<User | null>(this.readStoredUser());

  readonly token = this.tokenState.asReadonly();
  readonly user = this.userState.asReadonly();
  readonly hasToken = computed(() => this.tokenState() !== null);

  setToken(token: string): void {
    sessionStorage.setItem(TOKEN_KEY, token);
    this.tokenState.set(token);
  }

  setUser(user: User | null): void {
    if (user) {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(USER_KEY);
    }
    this.userState.set(user);
  }

  clear(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.tokenState.set(null);
    this.userState.set(null);
  }

  private readStoredUser(): User | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      sessionStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
