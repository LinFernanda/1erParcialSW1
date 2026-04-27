import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TramiteService } from '../../services/tramite.service';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics-dashboard.component.html',
  styleUrls: ['./analytics-dashboard.component.css']
})
export class AnalyticsDashboardComponent implements OnInit {

  resumen: any = null;
  cuellosDeBotella: any[] = [];
  cargaPorArea: any[] = [];
  rendimiento: any[] = [];

  loading = true;
  error = '';

  constructor(
    private tramiteService: TramiteService,
    private router: Router
  ) {}

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.loading = true;
    this.error = '';

    this.tramiteService.getAnalyticsCompleto().subscribe({
      next: (data) => {
        this.resumen = data.resumen;
        this.cuellosDeBotella = data.cuellosDeBotella || [];
        this.cargaPorArea = data.cargaPorArea || [];
        this.rendimiento = data.rendimientoFuncionarios || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error cargando analytics:', err);
        this.error = 'No se pudieron cargar las métricas. Verifique que el backend esté activo.';
        this.loading = false;
      }
    });
  }

  volverAlPanel() {
    this.router.navigate(['/admin/config']);
  }

  logout() {
    this.router.navigate(['/login']);
  }

  // Helpers para barras de progreso
  getBarWidth(value: number, max: number): string {
    if (max === 0) return '0%';
    return Math.min((value / max) * 100, 100) + '%';
  }

  getMaxPromedioHoras(): number {
    if (this.cuellosDeBotella.length === 0) return 1;
    return Math.max(...this.cuellosDeBotella.map(c => c.promedioHoras), 1);
  }

  getMaxCarga(): number {
    if (this.cargaPorArea.length === 0) return 1;
    return Math.max(...this.cargaPorArea.map(c => c.totalTramites), 1);
  }

  getMaxRendimiento(): number {
    if (this.rendimiento.length === 0) return 1;
    return Math.max(...this.rendimiento.map(r => r.promedioHoras), 1);
  }

  getSaturacionColor(nivel: string): string {
    switch(nivel) {
      case 'CRITICO': return '#ef4444';
      case 'ALTO': return '#f59e0b';
      case 'MODERADO': return '#3b82f6';
      default: return '#10b981';
    }
  }

  getEvaluacionColor(eval_: string): string {
    switch(eval_) {
      case 'EXCELENTE': return '#10b981';
      case 'BUENO': return '#3b82f6';
      case 'REGULAR': return '#f59e0b';
      case 'BAJO_RENDIMIENTO': return '#ef4444';
      default: return '#6b7280';
    }
  }

  getEvaluacionLabel(eval_: string): string {
    switch(eval_) {
      case 'BAJO_RENDIMIENTO': return 'Bajo Rendimiento';
      default: return eval_.charAt(0) + eval_.slice(1).toLowerCase();
    }
  }
}
