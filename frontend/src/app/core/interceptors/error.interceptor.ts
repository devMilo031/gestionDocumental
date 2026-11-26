import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ProblemDetail } from '../models/problem-detail.model';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { isLoginEndpoint } from '../utils/urls';

/** Traduce las respuestas de error de la API en cierre de sesión o notificación. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const notifications = inject(NotificationService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const problem = error.error as ProblemDetail | null;

      if (error.status === 401 && !isLoginEndpoint(request.url)) {
        authService.clearSession();
        const returnUrl = router.url.startsWith('/login') ? '/' : router.url;
        void router.navigate(['/login'], { queryParams: { returnUrl } });
      } else if (error.status === 403 && !isLoginEndpoint(request.url)) {
        notifications.error('No tienes permisos para realizar esta acción.');
      } else if (!isLoginEndpoint(request.url)) {
        notifications.error(
          problem?.detail ?? error.message ?? 'Se produjo un error inesperado.',
        );
      }

      return throwError(() => error);
    }),
  );
};
