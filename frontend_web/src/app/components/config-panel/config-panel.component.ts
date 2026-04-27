import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { TramiteService, PoliticaNegocio } from '../../services/tramite.service';

@Component({
  selector: 'app-config-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './config-panel.component.html',
  styleUrls: ['./config-panel.component.css']
})
export class ConfigPanelComponent implements OnInit {
  activeTab = 'departamentos'; // 'departamentos' | 'funcionarios' | 'politicas'

  departamentos: any[] = [];
  funcionarios: any[] = [];
  politicas: PoliticaNegocio[] = [];

  // Models for forms
  newDepto = { nombre: '', descripcion: '', rolesPermitidos: '' };
  newFunc = { nombreCompleto: '', email: '', password: '', departamentoId: '', rol: 'OPERATIVO' };

  loadingDeptos = false;
  loadingFuncs = false;
  loadingPoliticas = false;
  errorPolitica = '';

  private apiDeptos = 'http://localhost:8080/api/departamentos';
  private apiFuncs = 'http://localhost:8080/api/funcionarios';

  constructor(private http: HttpClient, private router: Router, private tramiteService: TramiteService) {}

  ngOnInit() {
    this.loadDepartamentos();
    this.loadFuncionarios();
    this.loadPoliticas();
  }

  setTab(tab: string) {
    this.activeTab = tab;
  }

  loadDepartamentos() {
    this.loadingDeptos = true;
    this.http.get<any[]>(this.apiDeptos).subscribe({
      next: (data) => {
        this.departamentos = data;
        this.loadingDeptos = false;
      },
      error: () => this.loadingDeptos = false
    });
  }

  loadFuncionarios() {
    this.loadingFuncs = true;
    this.http.get<any[]>(this.apiFuncs).subscribe({
      next: (data) => {
        this.funcionarios = data;
        this.loadingFuncs = false;
      },
      error: () => this.loadingFuncs = false
    });
  }

  saveDepartamento() {
    const payload = {
      ...this.newDepto,
      rolesPermitidos: this.newDepto.rolesPermitidos.split(',').map(r => r.trim())
    };

    this.http.post(this.apiDeptos, payload).subscribe({
      next: () => {
        this.newDepto = { nombre: '', descripcion: '', rolesPermitidos: '' };
        this.loadDepartamentos();
      }
    });
  }

  deleteDepartamento(id: string) {
    if(confirm('¿Seguro que deseas eliminar este departamento?')) {
      this.http.delete(`${this.apiDeptos}/${id}`).subscribe({
        next: () => this.loadDepartamentos()
      });
    }
  }

  saveFuncionario() {
    this.http.post(this.apiFuncs, this.newFunc).subscribe({
      next: () => {
        this.newFunc = { nombreCompleto: '', email: '', password: '', departamentoId: '', rol: 'OPERATIVO' };
        this.loadFuncionarios();
      }
    });
  }

  deleteFuncionario(id: string) {
    if(confirm('¿Seguro que deseas eliminar este funcionario?')) {
      this.http.delete(`${this.apiFuncs}/${id}`).subscribe({
        next: () => this.loadFuncionarios()
      });
    }
  }

  getDeptoName(id: string): string {
    const depto = this.departamentos.find(d => d.id === id);
    return depto ? depto.nombre : 'Desconocido';
  }

  // ═══ Políticas de Negocio ═══
  loadPoliticas() {
    this.loadingPoliticas = true;
    this.tramiteService.getPoliticas().subscribe({
      next: (data) => {
        this.politicas = data;
        this.loadingPoliticas = false;
      },
      error: () => this.loadingPoliticas = false
    });
  }

  irAlEditor() {
    this.router.navigate(['/admin/designer']);
  }

  irAlAnalytics() {
    this.router.navigate(['/admin/analytics']);
  }

  togglePoliticaActiva(politica: PoliticaNegocio) {
    this.errorPolitica = '';
    const updated = { ...politica, activa: !politica.activa };
    this.tramiteService.actualizarPolitica(politica.id!, updated).subscribe({
      next: () => this.loadPoliticas(),
      error: (err) => {
        if (err.error && err.error.message) {
          this.errorPolitica = err.error.message;
        } else {
          this.errorPolitica = 'Error al actualizar la política.';
        }
        setTimeout(() => this.errorPolitica = '', 6000);
      }
    });
  }

  deletePolitica(id: string) {
    this.errorPolitica = '';
    if (confirm('¿Seguro que deseas eliminar esta política?')) {
      this.tramiteService.eliminarPolitica(id).subscribe({
        next: () => this.loadPoliticas(),
        error: (err) => {
          if (err.error && err.error.message) {
            this.errorPolitica = err.error.message;
          } else {
            this.errorPolitica = 'Error al eliminar la política.';
          }
          setTimeout(() => this.errorPolitica = '', 6000);
        }
      });
    }
  }

  logout() {
    this.router.navigate(['/login']);
  }
}
