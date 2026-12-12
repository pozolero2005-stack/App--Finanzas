import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { User } from '@supabase/supabase-js';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private supabase = inject(SupabaseService).supabase;
  private router = inject(Router);

  currentUser = signal<User | null>(null);

  constructor() {
    // Escuchar cambios de sesión en tiempo real
    this.supabase.auth.onAuthStateChange((event, session) => {
      this.currentUser.set(session?.user ?? null);
      if (event === 'SIGNED_OUT') {
        this.router.navigate(['/login']);
      }
    });
  }

  /**
   * Espera a que Supabase recupere la sesión del almacenamiento local
   */
  async verificarSesion(): Promise<boolean> {
    const { data } = await this.supabase.auth.getSession();
    const usuario = data.session?.user ?? null;
    
    this.currentUser.set(usuario);
    
    return usuario !== null;
  }

  async signInWithPassword(email: string, pass: string) {
    return await this.supabase.auth.signInWithPassword({
      email,
      password: pass
    });
  }

  async signOut() {
    await this.supabase.auth.signOut();
    localStorage.removeItem('negocio_activo_id');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }
}