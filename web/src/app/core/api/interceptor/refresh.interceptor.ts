import { inject } from '@angular/core';
import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '@auth/service';
import { AppRoutes } from '@core/data';
import { API_ENDPOINTS } from '../data/constant/api-endpoints.constant';
import { isApiEndpoint, isApiRequest } from '../utils/api-url.util';

const AUTH_RETRY_ATTEMPTED = new HttpContextToken<boolean>(() => false);

const PUBLIC_AUTH_ENDPOINTS = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.refresh,
];

export const refreshInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      const isPublic = PUBLIC_AUTH_ENDPOINTS.some((endpoint) =>
        isApiEndpoint(request.url, endpoint),
      );

      if (
        isPublic ||
        request.context.get(AUTH_RETRY_ATTEMPTED) ||
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        error.error?.code !== 'api.auth.unauthorized'
      ) {
        return throwError(() => error);
      }
      const shouldRedirect = router.navigated;

      return auth.refreshSession().pipe(
        switchMap((refreshed) => {
          if (!refreshed) {
            auth.expireSession();

            const returnUrl = router.url.startsWith(AppRoutes.AUTH) ? undefined : router.url;

            if (shouldRedirect) {
              void router.navigate([AppRoutes.AUTH_LOGIN], {
                queryParams: returnUrl ? { returnUrl } : undefined,
              });
            }

            return throwError(() => error);
          }

          return next(
            request.clone({
              context: request.context.set(AUTH_RETRY_ATTEMPTED, true),
            }),
          );
        }),
      );
    }),
  );
};
