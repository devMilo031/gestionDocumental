import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TokenService } from '../services/token.service';
import { isLoginEndpoint } from '../utils/urls';

/** Añade el JWT a todas las peticiones salvo /api/auth/login. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(TokenService).token();

  if (!token || isLoginEndpoint(request.url)) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
