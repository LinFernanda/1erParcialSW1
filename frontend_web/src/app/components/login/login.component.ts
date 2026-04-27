import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(private router: Router, private authService: AuthService) {}

  onLogin() {
    this.error = '';
    if(!this.email || !this.password) {
      this.error = 'Por favor, rellena ambos campos.';
      return;
    }

    this.loading = true;
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        if (res.rol === 'ADMINISTRADOR') {
          this.router.navigate(['/admin/config']); // default route for admin
        } else {
          this.router.navigate(['/funcionario']);
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Credenciales inválidas o error en el servidor.';
      }
    });
  }
}
