import { Routes } from '@angular/router';
import { Dashboard } from './features/dashboard/dashboard';
import { Movimientos } from './features/movimientos/movimientos';
import { Tarjetas } from './features/tarjetas/tarjetas';
import { Login } from './features/login/login';
import { Catalogos } from './features/catalogos/catalogos';
import { authGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  
  // Todas estas rutas ahora piden estar logueado
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'movimientos', component: Movimientos, canActivate: [authGuard] },
  { path: 'tarjetas', component: Tarjetas, canActivate: [authGuard] },
  { path: 'catalogos', component: Catalogos, canActivate: [authGuard] },
  
  { path: '**', redirectTo: 'login' }
];