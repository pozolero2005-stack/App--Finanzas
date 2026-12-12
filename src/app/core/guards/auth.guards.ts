import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Si el signal tiene un usuario, lo dejamos pasar
  if (authService.currentUser()) {
    return true;
  }

  // Si no, lo mandamos al login
  return router.createUrlTree(['/login']);
};