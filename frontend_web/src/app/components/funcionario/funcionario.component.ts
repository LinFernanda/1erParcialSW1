import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { TramiteService, TramiteInstancia, PoliticaNegocio } from '../../services/tramite.service';
import { WebsocketService } from '../../services/websocket.service';
import { DynamicFormRendererComponent, FormField } from '../dynamic-form-renderer/dynamic-form-renderer.component';

@Component({
  selector: 'app-funcionario',
  standalone: true,
  imports: [CommonModule, FormsModule, DynamicFormRendererComponent],
  templateUrl: './funcionario.component.html',
  styleUrls: ['./funcionario.component.css']
})
export class FuncionarioComponent implements OnInit, OnDestroy {
  tramites: TramiteInstancia[] = [];
  politicas: PoliticaNegocio[] = [];
  tramiteSeleccionado: TramiteInstancia | null = null;
  mostrarFormulario = false;
  mostrarModalCrear = false;
  
  nuevoTramite: Partial<TramiteInstancia> = {};
  filtroEstado = '';
  filtroPrioridad = '';

  // WebSocket
  private subscriptions: Subscription[] = [];
  wsConnected = false;
  ultimaActualizacion: Date | null = null;
  notificacion: string = '';

  // Formulario dinámico del paso actual
  camposDinamicos: FormField[] = [];

  constructor(
    private tramiteService: TramiteService,
    private wsService: WebsocketService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.cargarTramites();
    this.cargarPoliticas();
    this.inicializarWebSocket();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  // ═══ WebSocket en Tiempo Real ═══
  private inicializarWebSocket() {
    // Actualización general de trámites
    this.subscriptions.push(
      this.wsService.getTramiteUpdates().subscribe(msg => {
        try {
          const tramiteActualizado: TramiteInstancia = JSON.parse(msg.body);
          this.actualizarTramiteEnLista(tramiteActualizado);
          this.ultimaActualizacion = new Date();
          this.wsConnected = true;
          this.cdr.detectChanges();
        } catch {}
      })
    );

    // Nuevo trámite creado
    this.subscriptions.push(
      this.wsService.getTramiteNuevo().subscribe(msg => {
        try {
          const nuevo: TramiteInstancia = JSON.parse(msg.body);
          if (!this.tramites.find(t => t.id === nuevo.id)) {
            this.tramites = [nuevo, ...this.tramites];
          }
          this.mostrarNotificacion(`📥 Nuevo trámite: "${nuevo.titulo}"`);
          this.ultimaActualizacion = new Date();
          this.cdr.detectChanges();
        } catch {}
      })
    );

    // Cambio de estado
    this.subscriptions.push(
      this.wsService.getTramiteEstado().subscribe(msg => {
        try {
          const actualizado: TramiteInstancia = JSON.parse(msg.body);
          this.actualizarTramiteEnLista(actualizado);
          this.mostrarNotificacion(`🔄 "${actualizado.titulo}" → ${actualizado.estado}`);
          this.cdr.detectChanges();
        } catch {}
      })
    );

    // Derivación a nuevo departamento
    this.subscriptions.push(
      this.wsService.getTramiteDerivacion().subscribe(msg => {
        try {
          const payload = JSON.parse(msg.body);
          this.mostrarNotificacion(`📋 Derivación: ${payload.tramiteId} → ${payload.departamento || 'Nuevo Depto.'}`);
          this.cargarTramites(); // Recargar completo para derivaciones
          this.cdr.detectChanges();
        } catch {}
      })
    );

    // Trámite eliminado
    this.subscriptions.push(
      this.wsService.getTramiteEliminado().subscribe(msg => {
        try {
          const id = JSON.parse(msg.body);
          this.tramites = this.tramites.filter(t => t.id !== id);
          this.mostrarNotificacion(`🗑️ Trámite eliminado`);
          this.cdr.detectChanges();
        } catch {}
      })
    );

    // Marcar conexión después del primer tick
    setTimeout(() => {
      this.wsConnected = true;
      this.cdr.detectChanges();
    }, 2000);
  }

  private actualizarTramiteEnLista(tramiteActualizado: TramiteInstancia) {
    const idx = this.tramites.findIndex(t => t.id === tramiteActualizado.id);
    if (idx >= 0) {
      this.tramites[idx] = tramiteActualizado;
      this.tramites = [...this.tramites]; // Trigger change detection
    } else {
      this.tramites = [tramiteActualizado, ...this.tramites];
    }
    // Si el trámite seleccionado es el que cambió, actualizarlo
    if (this.tramiteSeleccionado && this.tramiteSeleccionado.id === tramiteActualizado.id) {
      this.tramiteSeleccionado = tramiteActualizado;
    }
  }

  private mostrarNotificacion(texto: string) {
    this.notificacion = texto;
    setTimeout(() => { this.notificacion = ''; this.cdr.detectChanges(); }, 4000);
  }

  // ═══ Carga inicial HTTP ═══
  cargarTramites() {
    this.tramiteService.getTramites().subscribe({
      next: (data) => {
        this.tramites = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error cargando trámites:', err)
    });
  }

  cargarPoliticas() {
    this.tramiteService.getPoliticasActivas().subscribe({
      next: (data) => {
        this.politicas = data;
      },
      error: (err) => console.error('Error cargando políticas:', err)
    });
  }

  // ═══ Filtros semafóricos ═══
  get tramitesPendientes(): TramiteInstancia[] {
    return this.filtrarPorEstado('PENDIENTE');
  }

  get tramitesEnProceso(): TramiteInstancia[] {
    return this.filtrarPorEstado('EN_PROCESO');
  }

  get tramitesCompletados(): TramiteInstancia[] {
    return [...this.filtrarPorEstado('COMPLETADO'), ...this.filtrarPorEstado('FINALIZADO')];
  }

  get tramitesRechazados(): TramiteInstancia[] {
    return this.filtrarPorEstado('RECHAZADO');
  }

  private filtrarPorEstado(estado: string): TramiteInstancia[] {
    let filtrados = this.tramites.filter(t => t.estado === estado);
    if (this.filtroPrioridad) {
      filtrados = filtrados.filter(t => t.prioridad === this.filtroPrioridad);
    }
    return filtrados;
  }

  // ═══ Selección y formulario dinámico ═══
  seleccionarTramite(tramite: TramiteInstancia) {
    this.tramiteSeleccionado = tramite;
    this.mostrarFormulario = true;
    this.camposDinamicos = [];

    // Cargar el formulario dinámico desde la política
    if (tramite.politicaId) {
      this.tramiteService.getPoliticaPorId(tramite.politicaId).subscribe({
        next: (politica) => {
          // Buscar los campos del paso actual en el workflowJson
          if (politica.workflowJson) {
            try {
              const wf = JSON.parse(politica.workflowJson);
              const nodos = (wf.nodeDataArray || []).filter((n: any) => !n.isGroup);
              // Buscar el nodo del paso actual por orden o por nombre
              const pasoActualNodo = nodos.find((n: any) =>
                n.text === tramite.pasoActualNombre ||
                n.category === 'Action'
              );
              if (pasoActualNodo && pasoActualNodo.formSchema && pasoActualNodo.formSchema.length > 0) {
                this.camposDinamicos = pasoActualNodo.formSchema;
              } else {
                this.camposDinamicos = this.getCamposDefault();
              }
            } catch {
              this.camposDinamicos = this.getCamposDefault();
            }
          } else {
            // Generar campos default desde los pasos de la política
            this.camposDinamicos = this.getCamposDefault();
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.camposDinamicos = this.getCamposDefault();
          this.cdr.detectChanges();
        }
      });
    } else {
      this.camposDinamicos = this.getCamposDefault();
    }
  }

  private getCamposDefault(): FormField[] {
    return [
      { id: 'observaciones', label: 'Observaciones', type: 'text', required: false },
      { id: 'documento', label: 'Documento Adjunto', type: 'file', required: false }
    ];
  }

  cerrarFormulario() {
    this.mostrarFormulario = false;
    this.tramiteSeleccionado = null;
    this.camposDinamicos = [];
  }

  completarPaso(datosFormulario: any) {
    if (!this.tramiteSeleccionado) return;

    this.tramiteService.completarPaso(this.tramiteSeleccionado.id!, datosFormulario).subscribe({
      next: () => {
        this.mostrarNotificacion('✅ Paso completado correctamente');
        this.cerrarFormulario();
      },
      error: (err) => {
        console.error('Error:', err);
        alert('Error al completar el paso');
      }
    });
  }

  rechazarPaso() {
    if (!this.tramiteSeleccionado) return;
    
    const motivo = prompt('Ingrese el motivo del rechazo:');
    if (!motivo) return;

    this.tramiteService.rechazarPaso(this.tramiteSeleccionado.id!, motivo).subscribe({
      next: () => {
        this.mostrarNotificacion('❌ Trámite rechazado');
        this.cerrarFormulario();
      },
      error: (err) => {
        console.error('Error:', err);
        alert('Error al rechazar el trámite');
      }
    });
  }

  crearTramite() {
    if (!this.nuevoTramite.titulo || !this.nuevoTramite.solicitante) {
      alert('Complete los campos requeridos');
      return;
    }

    const tramite: TramiteInstancia = {
      titulo: this.nuevoTramite.titulo!,
      descripcion: this.nuevoTramite.descripcion || '',
      solicitante: this.nuevoTramite.solicitante!,
      estado: 'PENDIENTE',
      prioridad: this.nuevoTramite.prioridad || 'MEDIA',
      categoria: this.nuevoTramite.categoria || 'GENERAL',
      pasoActual: 0
    };

    this.tramiteService.crearTramite(tramite).subscribe({
      next: (creado) => {
        if (this.nuevoTramite.politicaId) {
          this.tramiteService.asignarPolitica(this.nuevoTramite.politicaId!, creado.id!).subscribe({
            next: () => {
              this.mostrarNotificacion('✅ Trámite creado con política asignada');
              this.mostrarModalCrear = false;
              this.nuevoTramite = {};
            },
            error: () => {
              this.mostrarNotificacion('⚠️ Trámite creado (sin política)');
              this.mostrarModalCrear = false;
              this.nuevoTramite = {};
            }
          });
        } else {
          this.mostrarNotificacion('✅ Trámite creado correctamente');
          this.mostrarModalCrear = false;
          this.nuevoTramite = {};
        }
      },
      error: (err) => {
        console.error('Error:', err);
        alert('Error al crear trámite');
      }
    });
  }

  getColorPrioridad(prioridad: string | undefined): string {
    switch (prioridad) {
      case 'URGENTE': return 'bg-red-100 text-red-800';
      case 'ALTA': return 'bg-orange-100 text-orange-800';
      case 'MEDIA': return 'bg-yellow-100 text-yellow-800';
      case 'BAJA': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  logout() {
    this.router.navigate(['/login']);
  }
}