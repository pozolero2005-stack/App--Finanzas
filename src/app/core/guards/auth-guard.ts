import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Esperamos a que el servicio verifique la sesión de forma real
  const estaAutenticado = await authService.verificarSesion();

  if (estaAutenticado) {
    return true; // Adelante, puedes pasar
  }

  // Si no hay sesión, te mandamos de regreso al login
  return router.createUrlTree(['/login']);
};