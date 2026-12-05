import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';

export const authenticationInterceptor: HttpInterceptorFn = (request, nextHandler) => {
  const authenticationService = inject(AuthenticationService);
  const router = inject(Router);
  const authenticationToken = authenticationService.getAuthenticationToken();

  const isApiRequest = request.url.startsWith('/api/');
  const isAuthenticationEndpoint =
    request.url.startsWith('/api/login_user') ||
    request.url.startsWith('/api/register_user');

  const outgoingRequest =
    authenticationToken && isApiRequest
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${authenticationToken}`
          }
        })
      : request;

  return nextHandler(outgoingRequest).pipe(
    catchError((httpError: unknown) => {
      if (
        httpError instanceof HttpErrorResponse &&
        httpError.status === 401 &&
        isApiRequest &&
        !isAuthenticationEndpoint
      ) {
        authenticationService.logoutUser();
        router.navigate(['/account']);
      }

      return throwError(() => httpError);
    })
  );
};