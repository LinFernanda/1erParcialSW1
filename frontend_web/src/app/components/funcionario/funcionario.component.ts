import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-funcionario',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './funcionario.component.html'
})
export class FuncionarioComponent {
  
  constructor(private router: Router) {}

  logout() {
    this.router.navigate(['/login']);
  }
}
