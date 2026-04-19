import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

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

  constructor(private router: Router) {}

  onLogin() {
    this.error = '';
    if(!this.email || !this.password) {
      this.error = 'Por favor, rellena ambos campos.';
      return;
    }

    // 🔒 Encriptación en el Cliente (Base64 como ejemplo didáctico)
    // En producción se enviaría al Backend y se usaría bcrypt o SHA256
    const passwordEncriptada = btoa(this.password);
    console.log("Contraseña Original:", this.password);
    console.log("Contraseña Encriptada (Base64) enviada al sistema:", passwordEncriptada);

    // Lógica rápida de enrutamiento basado en credenciales (Mock)
    if(this.email.includes('admin')) {
      this.router.navigate(['/admin']);
    } else if(this.email.includes('func')) {
      this.router.navigate(['/funcionario']);
    } else {
      this.error = 'No se reconoce el rol. Usa "admin" para administrar políticas o "func" para operar trámites.';
    }
  }
}
