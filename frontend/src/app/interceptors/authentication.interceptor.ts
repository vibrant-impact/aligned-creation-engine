import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthenticationService } from '../services/authentication.service';

export const authenticationInterceptor: HttpInterceptorFn = (request, nextHandler) => {
  const authenticationService = inject(AuthenticationService);
  const authenticationToken = authenticationService.getAuthenticationToken();

  if (authenticationToken && request.url.startsWith('/api/')) {
    const authenticatedRequest = request.clone({
      setHeaders: {
        Authorization: `Bearer ${authenticationToken}`
      }
    });
    return nextHandler(authenticatedRequest);
  }

  return nextHandler(request);
};