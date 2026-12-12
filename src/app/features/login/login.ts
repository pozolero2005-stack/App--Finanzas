import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  
  email = signal('');
  password = signal('');
  showPassword = signal(false);
  
  loading = signal(false);
  errorMessage = signal('');

  async ngOnInit() {
    const yaConectado = await this.authService.verificarSesion();
    if (yaConectado) {
      this.router.navigate(['/dashboard']);
    }
  }

  togglePassword() {
    this.showPassword.update(v => !v);
  }

  async onSubmit() {
    if (!this.email() || !this.password()) return;
    
    this.loading.set(true);
    this.errorMessage.set('');

    const { error } = await this.authService.signInWithPassword(this.email(), this.password());

    if (error) {
      this.errorMessage.set('Correo o contraseña incorrectos. Inténtalo de nuevo.');
      this.loading.set(false);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }
}