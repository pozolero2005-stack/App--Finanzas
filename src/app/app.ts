import { Component, signal, inject } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { Navbar } from './shared/components/navbar/navbar';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Navbar],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('app-finanzas');
  mostrarNavbar = signal(false);
  private router = inject(Router);

  constructor() {
    // Escuchamos los cambios de ruta
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      // Si la ruta NO es '/login', mostramos el navbar
      // Nota: También ocultamos si es solo '/' que redirige a login
      const url = event.urlAfterRedirects;
      this.mostrarNavbar.set(url !== '/login' && url !== '/');
    });
  }
}