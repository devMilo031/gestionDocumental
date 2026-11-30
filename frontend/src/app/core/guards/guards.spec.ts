import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Role } from '../models/role.model';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

describe('guards', () => {
  let authenticated: boolean;
  let currentRole: Role | null;
  let router: Router;

  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/folders' } as RouterStateSnapshot;

  function run(guard: CanActivateFn): boolean | UrlTree {
    return TestBed.runInInjectionContext(
      () => guard(route, state),
    ) as boolean | UrlTree;
  }

  beforeEach(() => {
    authenticated = false;
    currentRole = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => authenticated,
            hasAnyRole: (allowed: readonly Role[]) =>
              currentRole !== null && allowed.includes(currentRole),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  it('authGuard redirects to /login keeping returnUrl when there is no session', () => {
    const result = run(authGuard);

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Ffolders',
    );
  });

  it('authGuard allows the route when authenticated', () => {
    authenticated = true;

    expect(run(authGuard)).toBe(true);
  });

  it('roleGuard redirects to /login when there is no session', () => {
    const result = run(roleGuard(['ROLE_ADMIN']));

    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Ffolders',
    );
  });

  it('roleGuard redirects to /forbidden when the role is not allowed', () => {
    authenticated = true;
    currentRole = 'ROLE_APPROVER';

    const result = run(roleGuard(['ROLE_ADMIN', 'ROLE_UPLOADER']));

    expect(router.serializeUrl(result as UrlTree)).toBe('/forbidden');
  });

  it('roleGuard denies access when no role is allowed', () => {
    authenticated = true;
    currentRole = 'ROLE_UPLOADER';

    const result = run(roleGuard([]));

    expect(router.serializeUrl(result as UrlTree)).toBe('/forbidden');
  });

  it('roleGuard allows an authorized role', () => {
    authenticated = true;
    currentRole = 'ROLE_UPLOADER';

    expect(run(roleGuard(['ROLE_ADMIN', 'ROLE_UPLOADER']))).toBe(true);
  });
});
