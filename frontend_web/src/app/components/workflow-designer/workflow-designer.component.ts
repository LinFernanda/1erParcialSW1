import { Component, ChangeDetectorRef, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WebsocketService } from '../../services/websocket.service';
import { TramiteService, PoliticaNegocio, NodoActividad } from '../../services/tramite.service';
import { FormBuilderComponent } from '../form-builder/form-builder.component';
import { WorkflowCanvasComponent } from '../workflow-canvas/workflow-canvas.component';

@Component({
  selector: 'app-workflow-designer',
  standalone: true,
  imports: [CommonModule, FormsModule, FormBuilderComponent, WorkflowCanvasComponent],
  templateUrl: './workflow-designer.component.html',
  styleUrl: './workflow-designer.component.scss'
})
export class WorkflowDesignerComponent implements OnInit, OnDestroy {
  
  public policyName: string = 'Política de Nuevos Medidores';
  public onlineUsers: number = 1;
  public clientId: string = Math.random().toString(36).substring(2, 9);
  public userName: string = 'Admin-' + this.clientId.substring(0, 4).toUpperCase();
  public userColor: string = '#10b981';
  private wsSubscription!: Subscription;
  public editandoAhora: string = '';

  public selectedNode: any = null;
  public selectedGroup: any = null;
  public tipoFlujoSeleccionado: 'LINEAL' | 'ALTERNATIVO' | 'REPETITIVO' | 'PARALELO' = 'LINEAL';
  public categorias: string[] = ['SERVICIOS', 'PERMISOS', 'FISCALIZACION', 'GENERAL'];
  public categoriaSeleccionada: string = 'SERVICIOS';
  public ultimosEditores: string[] = [];
  public colores: string[] = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  public workflowJson: string = '{ "class": "GraphLinksModel", "nodeDataArray": [], "linkDataArray": [] }';

  @ViewChild(WorkflowCanvasComponent) canvasComponent!: WorkflowCanvasComponent;

  // Elementos de la paleta para drag-and-drop
  public paletteItems = [
    { category: 'Start', text: 'Inicio', icon: '▶', color: '#1e293b', textColor: 'white' },
    { category: 'Action', text: 'Actividad', icon: '⬜', color: '#6366f1', textColor: 'white' },
    { category: 'Decision', text: 'Decisión', icon: '◇', color: '#d97706', textColor: 'white' },
    { category: 'Fork', text: 'Bifurcación', icon: '▮', color: '#111827', textColor: 'white' },
    { category: 'End', text: 'Fin', icon: '⏹', color: '#1e293b', textColor: 'white' },
  ];

  public groupItem = { text: 'Nuevo Departamento', isGroup: true };

  constructor(
    private router: Router, 
    private cdr: ChangeDetectorRef, 
    private wsService: WebsocketService,
    private tramiteService: TramiteService
  ) {}

  ngOnInit() {
    const colores = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    this.userColor = colores[Math.floor(Math.random() * colores.length)];
    
    // Restaurar del localStorage
    const savedWorkflow = localStorage.getItem('workflow-json');
    const savedName = localStorage.getItem('workflow-name');

    if (savedWorkflow) {
      this.workflowJson = savedWorkflow;
    }
    if (savedName) {
      this.policyName = savedName;
    }

    // Suscribirse a WebSocket
    this.wsSubscription = this.wsService.getWorkflowUpdates().subscribe((msg) => {
      try {
        const payload = JSON.parse(msg.body);
        
        if (payload.type === 'USERS_UPDATE') {
          this.onlineUsers = payload.onlineCount || 1;
          this.cdr.detectChanges();
          return;
        }
        
        if (payload.clientId === this.clientId) return;

        this.onlineUsers = Math.max(this.onlineUsers, payload.onlineCount || 2);
        
        if (payload.workflowJson) this.workflowJson = payload.workflowJson;
        if (payload.name) this.policyName = payload.name;
        
        if (payload.userName) {
          this.editandoAhora = `${payload.userName} está editando...`;
          if (!this.ultimosEditores.includes(payload.userName)) {
            this.ultimosEditores.unshift(payload.userName);
            if (this.ultimosEditores.length > 3) this.ultimosEditores.pop();
          }
          setTimeout(() => { this.editandoAhora = ''; }, 3000);
        }
        
        this.cdr.detectChanges();
      } catch (e) {}
    });

    setTimeout(() => {
      this.wsService.joinSession(this.clientId, this.userName);
    }, 500);
  }

  ngOnDestroy() {
    this.wsService.leaveSession(this.clientId, this.userName);
    if(this.wsSubscription) this.wsSubscription.unsubscribe();
  }

  // ── Drag desde paleta ──
  onPaletteDragStart(e: DragEvent, item: any) {
    e.dataTransfer?.setData('text/plain', JSON.stringify(item));
  }

  onGroupDragStart(e: DragEvent) {
    e.dataTransfer?.setData('text/plain', JSON.stringify(this.groupItem));
  }

  // ── Eventos del canvas ──
  onModelChanged(json: string) {
    this.workflowJson = json;
    this.autoSave();
  }

  onNodeSelected(node: any) {
    if (node && node.isGroup) {
      this.selectedGroup = node;
      this.selectedNode = null;
    } else {
      this.selectedNode = node;
      this.selectedGroup = null;
    }
  }

  deseleccionar() {
    this.selectedNode = null;
    this.selectedGroup = null;
  }

  deleteSelected() {
    if (this.canvasComponent) {
      this.canvasComponent.deleteSelected();
    }
  }

  private autoSave() {
    localStorage.setItem('workflow-json', this.workflowJson);
    localStorage.setItem('workflow-name', this.policyName);
    
    this.wsService.publishWorkflowChange({
      type: 'CANVAS_UPDATE',
      clientId: this.clientId,
      userName: this.userName,
      name: this.policyName,
      workflowJson: this.workflowJson,
      onlineCount: this.onlineUsers
    });
  }

  saveLocal() {
    this.autoSave();
    alert('¡Política guardada exitosamente (Modo Local)!');
  }

  publishWorkflow() {
    this.autoSave();
    
    try {
      const parsed = JSON.parse(this.workflowJson);
      const nodeDataArray = parsed.nodeDataArray || [];
      const linkDataArray = parsed.linkDataArray || [];

      const groupMap = new Map<any, string>();
      nodeDataArray.forEach((node: any) => {
        if (node.isGroup) {
          groupMap.set(node.key, node.text || 'Sin Nombre');
        }
      });

      const pasos: NodoActividad[] = [];
      let index = 1;
      
      const actualNodes = nodeDataArray.filter((n: any) => !n.isGroup);
      
      actualNodes.forEach((node: any) => {
        let tipo = 'NORMAL';
        if (node.category === 'Start') tipo = 'START';
        else if (node.category === 'End') tipo = 'END';
        else if (node.category === 'Decision') tipo = 'DECISION';
        else if (node.category === 'Fork') tipo = 'FORK';

        pasos.push({
          id: String(node.key),
          nombre: node.text || node.category || ('Paso ' + index),
          departamento: node.group ? (groupMap.get(node.group) || 'General') : 'General',
          tipo: tipo,
          orden: index++
        });
      });

      const politica: PoliticaNegocio = {
        nombre: this.policyName,
        descripcion: 'Política importada desde el editor visual',
        categoria: this.categoriaSeleccionada,
        tipoFlujo: this.tipoFlujoSeleccionado,
        activa: true,
        pasos: pasos,
        workflowJson: this.workflowJson
      };

      this.tramiteService.crearPolitica(politica).subscribe({
        next: (res) => {
          alert('¡Política guardada en la base de datos y lista para ser usada por los funcionarios!');
        },
        error: (err) => {
          console.error(err);
          if (err.error && err.error.message) {
            alert('Restricción: ' + err.error.message);
          } else {
            alert('Hubo un error al publicar la política en el backend.');
          }
        }
      });
      
    } catch (e) {
      console.error("Error parseando diagrama", e);
      alert('Error al procesar el diagrama para exportar.');
    }
  }

  onFormSchemaUpdated(schema: any) {
    if (this.selectedNode && this.canvasComponent) {
      this.selectedNode.formSchema = schema;
      this.canvasComponent.updateNodeData(this.selectedNode.key, { formSchema: schema });
    }
  }

  volverAlPanel() {
    this.router.navigate(['/admin/config']);
  }

  logout() {
    this.router.navigate(['/login']);
  }
}