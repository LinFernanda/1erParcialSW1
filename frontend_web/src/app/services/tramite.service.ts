import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TramiteInstancia {
  id?: string;
  titulo: string;
  descripcion?: string;
  solicitante: string;
  estado: string;
  categoria?: string;
  prioridad?: string;
  observaciones?: string;
  politicaId?: string;
  politicaNombre?: string;
  pasoActual: number;
  pasoActualNombre?: string;
  pasoActualDepartamento?: string;
  historialPasos?: HistorialPaso[];
  fechaCreacion?: string;
  fechaActualizacion?: string;
}

export interface HistorialPaso {
  pasoId: string;
  pasoNombre: string;
  departamento: string;
  orden: number;
  fechaEntrada: string;
  fechaSalida?: string;
  estado: string;
  rechazado?: boolean;
  motivoRechazo?: string;
}

export interface PoliticaNegocio {
  id?: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoFlujo: 'LINEAL' | 'ALTERNATIVO' | 'REPETITIVO' | 'PARALELO';
  activa: boolean;
  pasos: NodoActividad[];
  workflowJson?: string;
}

export interface NodoActividad {
  id: string;
  nombre: string;
  departamento: string;
  tipo: string;
  orden: number;
}

@Injectable({
  providedIn: 'root'
})
export class TramiteService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  getTramites(): Observable<TramiteInstancia[]> {
    return this.http.get<TramiteInstancia[]>(`${this.apiUrl}/tramites`);
  }

  getTramitePorId(id: string): Observable<TramiteInstancia> {
    return this.http.get<TramiteInstancia>(`${this.apiUrl}/tramites/${id}`);
  }

  crearTramite(tramite: TramiteInstancia): Observable<TramiteInstancia> {
    return this.http.post<TramiteInstancia>(`${this.apiUrl}/tramites`, tramite);
  }

  actualizarTramite(id: string, tramite: TramiteInstancia): Observable<TramiteInstancia> {
    return this.http.put<TramiteInstancia>(`${this.apiUrl}/tramites/${id}`, tramite);
  }

  cambiarEstado(id: string, estado: string): Observable<TramiteInstancia> {
    return this.http.patch<TramiteInstancia>(`${this.apiUrl}/tramites/${id}/estado`, { estado });
  }

  eliminarTramite(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/tramites/${id}`);
  }

  getPoliticas(): Observable<PoliticaNegocio[]> {
    return this.http.get<PoliticaNegocio[]>(`${this.apiUrl}/politicas`);
  }

  getPoliticasActivas(): Observable<PoliticaNegocio[]> {
    return this.http.get<PoliticaNegocio[]>(`${this.apiUrl}/politicas/activas`);
  }

  getPoliticaPorId(id: string): Observable<PoliticaNegocio> {
    return this.http.get<PoliticaNegocio>(`${this.apiUrl}/politicas/${id}`);
  }

  crearPolitica(politica: PoliticaNegocio): Observable<PoliticaNegocio> {
    return this.http.post<PoliticaNegocio>(`${this.apiUrl}/politicas`, politica);
  }

  actualizarPolitica(id: string, politica: PoliticaNegocio): Observable<PoliticaNegocio> {
    return this.http.put<PoliticaNegocio>(`${this.apiUrl}/politicas/${id}`, politica);
  }

  eliminarPolitica(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/politicas/${id}`);
  }

  asignarPolitica(politicaId: string, tramiteId: string): Observable<string> {
    return this.http.post<string>(`${this.apiUrl}/politicas/${politicaId}/asignar/${tramiteId}`, {});
  }

  completarPaso(tramiteId: string, datos?: any): Observable<TramiteInstancia> {
    return this.http.post<TramiteInstancia>(`${this.apiUrl}/flujo/${tramiteId}/completar`, datos || {});
  }

  rechazarPaso(tramiteId: string, motivo: string): Observable<TramiteInstancia> {
    return this.http.post<TramiteInstancia>(`${this.apiUrl}/flujo/${tramiteId}/rechazar`, { motivo });
  }

  getHistorial(tramiteId: string): Observable<HistorialPaso[]> {
    return this.http.get<HistorialPaso[]>(`${this.apiUrl}/flujo/${tramiteId}/historial`);
  }

  // ═══ Analytics ═══
  getAnalyticsResumen(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/analytics/resumen`);
  }

  getAnalyticsCuellosDeBotella(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/analytics/cuellos-de-botella`);
  }

  getAnalyticsCargaPorArea(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/analytics/carga-por-area`);
  }

  getAnalyticsRendimiento(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/analytics/rendimiento-funcionarios`);
  }

  getAnalyticsCompleto(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/analytics/completo`);
  }
}