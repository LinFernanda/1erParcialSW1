import { Component, ChangeDetectorRef, ViewEncapsulation, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WebsocketService } from '../../services/websocket.service';
import { FormBuilderComponent } from '../form-builder/form-builder.component';
import { DiagramComponent, PaletteComponent, DataSyncService } from 'gojs-angular';
import * as go from 'gojs';

export interface WorkflowNode {
  id: string;
  name: string;
  type: string;
  formSchema: any[];
}

@Component({
  selector: 'app-workflow-designer',
  standalone: true,
  imports: [CommonModule, FormsModule, FormBuilderComponent, DiagramComponent, PaletteComponent],
  templateUrl: './workflow-designer.component.html',
  styleUrl: './workflow-designer.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class WorkflowDesignerComponent implements OnInit {
  
  public policyName: string = 'Política de Nuevos Medidores';
  public onlineUsers: number = 1;
  public clientId: string = Math.random().toString(36).substring(2, 9); // UUID Creador
  private wsSubscription!: Subscription;

  public selectedNode: any = null;

  // Estado del Grafo (Nodos y Links)
  public state = {
    diagramNodeData: [
      { key: 'Lane1', text: 'Recepción', isGroup: true, category: 'SwimLane' },
      { key: 'Lane2', text: 'Revisión Técnica', isGroup: true, category: 'SwimLane' },
      { key: 'Lane3', text: 'Dirección General', isGroup: true, category: 'SwimLane' },
      { key: 'Start', category: 'Start', group: 'Lane1', loc: '50 50' },
      { key: 'Action1', category: 'Action', text: 'Llenar Solicitud', group: 'Lane1', loc: '150 50', formSchema: [] }
    ],
    diagramLinkData: [
      { from: 'Start', fromPort: 'R', to: 'Action1', toPort: 'L' }
    ],
    diagramModelData: { prop: 'value' },
    skipsDiagramUpdate: true
  };

  // Nodos UML 2.5 disponibles
  public paletteUmlData = [
    { category: 'Start', text: 'Inicio' },
    { category: 'Action', text: 'Actividad', formSchema: [] },
    { category: 'Decision', text: 'Decisión' },
    { category: 'Fork', text: 'Bifurcación / Unión' },
    { category: 'End', text: 'Fin' }
  ];

  // Calles / Estructura Empresa
  public paletteSwimlaneData = [
    { category: 'SwimLane', text: 'Atención al Cliente', isGroup: true },
    { category: 'SwimLane', text: 'Dpto. Técnico', isGroup: true },
    { category: 'SwimLane', text: 'Tesorería', isGroup: true }
  ];

  constructor(private router: Router, private cdr: ChangeDetectorRef, private wsService: WebsocketService) {}

  ngOnInit() {
    // 1. Restaurar Caché (Para uniones tardías o refrescos)
    const savedNodes = localStorage.getItem('workflow-nodes');
    const savedLinks = localStorage.getItem('workflow-links');
    const savedName = localStorage.getItem('workflow-name');

    if (savedNodes && savedLinks) {
      this.state.diagramNodeData = JSON.parse(savedNodes);
      this.state.diagramLinkData = JSON.parse(savedLinks);
    }
    if (savedName) {
      this.policyName = savedName;
    }

    // 2. Suscribirse al servidor Multijugador
    this.wsSubscription = this.wsService.getWorkflowUpdates().subscribe((msg) => {
      const payload = JSON.parse(msg.body);
      
      // Si el paquete fue enviado por nosotros mismos, lo ignoramos para evitar el Echo
      if (payload.clientId === this.clientId) return;

      this.onlineUsers = payload.onlineCount || 2; // Simulación UI

      // Actualizar el estado con el JSON del compañero remoto
      this.state.skipsDiagramUpdate = false; // Angular -> GoJS
      this.state.diagramNodeData = payload.nodes;
      this.state.diagramLinkData = payload.links;
      this.policyName = payload.name;
      
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy() {
    if(this.wsSubscription) this.wsSubscription.unsubscribe();
  }

  // ===============================
  // INICIALIZACIÓN DEL LIENZO GoJS
  // ===============================
  public initDiagram = (): go.Diagram => {
    const $ = go.GraphObject.make;

    const dia = $(go.Diagram, {
      'undoManager.isEnabled': true,
      // Se eliminó GridLayout. El Diagrama principal es 100% libre, sin rejilla ni auto-acomodo.
      model: $(go.GraphLinksModel, {
        nodeGroupKeyProperty: 'group', // Mapear nodos adentro de Lanes
        linkFromPortIdProperty: 'fromPort', // <-- ESENCIAL PARA DIBUJAR FLECHAS DESDE LOS PUNTOS
        linkToPortIdProperty: 'toPort'
      })
    });

    // Plantilla Aristas (Links ortogonales UML)
    dia.linkTemplate =
      $(go.Link,
        { routing: go.Link.AvoidsNodes, corner: 5, relinkableFrom: true, relinkableTo: true },
        $(go.Shape, { strokeWidth: 2, stroke: '#4f46e5' }), // línea
        $(go.Shape, { toArrow: 'Standard', stroke: null, fill: '#4f46e5' }) // flecha
      );

    // Función Helper para crear Puertos de Conexión (estilo Draw.io)
    // Se aumentó radicalmente el tamaño para que sea MUY FÁCIL engancharlas
    function makePort(name: string, spot: go.Spot) {
      return $(go.Shape, "Circle",
        {
          fill: "#6366f1", stroke: "#ffffff", strokeWidth: 1.5,
          desiredSize: new go.Size(12, 12),
          alignment: spot, alignmentFocus: spot,
          portId: name, fromSpot: spot, toSpot: spot,
          fromLinkable: true, toLinkable: true, cursor: "pointer",
          fromLinkableDuplicates: true, toLinkableDuplicates: true
        });
    }

    // ==========================================
    // PLANTILLAS UML 2.5
    // ==========================================

    // 1. Nodo de Acción (Action Node - Rectangle redondeado)
    dia.nodeTemplateMap.add('Action',
      $(go.Node, 'Spot',
        { locationSpot: go.Spot.Center, cursor: 'move' },
        new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
        $(go.Panel, 'Auto',
          $(go.Shape, 'RoundedRectangle', { fill: '#ffffff', stroke: '#6366f1', strokeWidth: 2 },
            new go.Binding('stroke', 'isSelected', (s) => s ? '#10b981' : '#6366f1').ofObject()),
          $(go.TextBlock, { margin: 12, font: 'bold 12px sans-serif', stroke: '#1f2937', editable: true },
            new go.Binding('text', 'text').makeTwoWay())
        ),
        makePort("T", go.Spot.Top), makePort("L", go.Spot.Left), makePort("R", go.Spot.Right), makePort("B", go.Spot.Bottom)
      )
    );

    // 2. Nodo de Control: Inicio (Start - Black Circle)
    dia.nodeTemplateMap.add('Start',
      $(go.Node, 'Spot',
        { locationSpot: go.Spot.Center, cursor: 'move' },
        new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
        $(go.Shape, 'Circle', { width: 30, height: 30, fill: '#1f2937', stroke: null }),
        makePort("R", go.Spot.Right), makePort("B", go.Spot.Bottom)
      )
    );

    // 3. Nodo de Control: Final (End - Bullseye Circle)
    dia.nodeTemplateMap.add('End',
      $(go.Node, 'Spot',
        { locationSpot: go.Spot.Center, cursor: 'move' },
        new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
        $(go.Panel, 'Auto',
          $(go.Shape, 'Circle', { width: 30, height: 30, fill: '#ffffff', stroke: '#1f2937', strokeWidth: 3 }),
          $(go.Shape, 'Circle', { width: 18, height: 18, fill: '#1f2937', stroke: null })
        ),
        makePort("T", go.Spot.Top), makePort("L", go.Spot.Left) // Receptores
      )
    );

    // 4. Decisión / Condición (Diamond)
    dia.nodeTemplateMap.add('Decision',
      $(go.Node, 'Spot',
        { locationSpot: go.Spot.Center, cursor: 'move' },
        new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
        $(go.Panel, 'Auto',
          $(go.Shape, 'Diamond', { fill: '#fef3c7', stroke: '#d97706', strokeWidth: 2, width: 45, height: 45 }),
          $(go.TextBlock, '?', { font: 'bold 16px sans-serif', stroke: '#92400e' })
        ),
        makePort("T", go.Spot.Top), makePort("L", go.Spot.Left), makePort("R", go.Spot.Right), makePort("B", go.Spot.Bottom)
      )
    );

    // 5. Fork / Join (Thick Bar Horizontal)
    dia.nodeTemplateMap.add('Fork',
      $(go.Node, 'Spot',
        { locationSpot: go.Spot.Center, cursor: 'move' },
        new go.Binding('location', 'loc', go.Point.parse).makeTwoWay(go.Point.stringify),
        $(go.Shape, 'Rectangle', { fill: '#111827', stroke: null, width: 8, height: 80 }),
        makePort("T", go.Spot.Top), makePort("L", go.Spot.Left), makePort("R", go.Spot.Right), makePort("B", go.Spot.Bottom)
      )
    );

    // ==========================================
    // SWIMLANES (Groups verticales tipo columna)
    // ==========================================
    dia.groupTemplateMap.add('SwimLane',
      $(go.Group, 'Vertical',
        {
          selectionObjectName: 'SHAPE',  
          computesBoundsAfterDrag: true,
          handlesDragDropForMembers: true,
          // Al remover el Layout interno y el mouseDrop customizado, las figuras quedan totalmente libres / estáticas donde el cursor del usuario las suelte (Drag & Drop Libre)
        },
        // Cabecera superior del carril
        $(go.Panel, 'Auto',
          { height: 40, stretch: go.GraphObject.Horizontal }, // Estirarse a lo ancho del cuerpo
          $(go.Shape, 'Rectangle', { fill: '#1e293b', stroke: null }),
          $(go.TextBlock, { font: 'bold 12px sans-serif', stroke: 'white', editable: true, alignment: go.Spot.Center },
            new go.Binding('text', 'text').makeTwoWay())
        ),
        // Cuerpo vertical del carril (Contenedor Drop)
        $(go.Panel, 'Auto',
          // Mínimo de 300px de ancho y 800px de caída vertical
          $(go.Shape, 'Rectangle', { name: 'SHAPE', minSize: new go.Size(300, 800), fill: 'rgba(243, 244, 246, 0.4)', stroke: '#94a3b8', strokeWidth: 1, strokeDashArray: [5, 5] },
            new go.Binding('fill', 'isHighlighted', h => h ? 'rgba(209, 213, 219, 0.5)' : 'rgba(243, 244, 246, 0.4)').ofObject()),
          $(go.Placeholder, { padding: 20, alignment: go.Spot.TopLeft }) // <-- Fijado al tope para habilitar el espacio amarillo
        )
      )
    );

    // Eventos de selección para pasar info al FormBuilder (Solo en Action Nodes)
    dia.addDiagramListener('ChangedSelection', (e) => {
      const selected = dia.selection.first();
      // Verificamos si es Nodo de "Acción" (los que tienen formularios)
      if (selected instanceof go.Node && selected.category === 'Action') {
        const nodeData = selected.data;
        // Mock data binding object para que Angular reaccione
        this.selectedNode = {
          id: nodeData.key,
          name: nodeData.text,
          type: 'action',
          formSchema: nodeData.formSchema || []
        };
      } else {
        this.selectedNode = null;
      }
      this.cdr.detectChanges(); // Forzar actualización de pantalla en Angular
    });

    this.myDiagram = dia;
    return dia;
  }

  // ===============================
  // INICIALIZACIÓN DE LA PALETA
  // ===============================
  public initPalette = (): go.Palette => {
    const $ = go.GraphObject.make;
    const palette = $(go.Palette, {
      model: $(go.GraphLinksModel) 
    });
    
    // Compartir los mismos mapas visuales del diagrama a la paleta
    // Nota: Es mejor referenciar el Diagrama real pero para aislar dependencias re-declaramos base simple:
    
    palette.nodeTemplateMap.add('Action',
      $(go.Node, 'Auto',
        $(go.Shape, 'RoundedRectangle', { fill: '#ffffff', stroke: '#6366f1', strokeWidth: 2, width: 120, height: 40 }),
        $(go.TextBlock, { margin: 5, font: 'bold 12px sans-serif', stroke: '#1f2937' }, new go.Binding('text', 'text'))
      )
    );
    palette.nodeTemplateMap.add('Start',
      $(go.Node, 'Auto', $(go.Shape, 'Circle', { width: 30, height: 30, fill: '#1f2937' }))
    );
    palette.nodeTemplateMap.add('End',
      $(go.Node, 'Spot',
        $(go.Shape, 'Circle', { width: 30, height: 30, fill: '#ffffff', stroke: '#1f2937', strokeWidth: 3 }),
        $(go.Shape, 'Circle', { width: 15, height: 15, fill: '#1f2937', stroke: null })
      )
    );
    palette.nodeTemplateMap.add('Decision',
      $(go.Node, 'Spot',
        $(go.Shape, 'Diamond', { fill: '#fef3c7', stroke: '#d97706', width: 40, height: 40 }),
        $(go.TextBlock, '?', { font: 'bold 16px sans-serif', stroke: '#92400e' })
      )
    );
    palette.nodeTemplateMap.add('Fork',
      $(go.Node, 'Auto', $(go.Shape, 'Rectangle', { fill: '#111827', width: 4, height: 60 }))
    );
    palette.groupTemplateMap.add('SwimLane',
      $(go.Group, 'Vertical',
        $(go.TextBlock, { font: 'bold 12px sans-serif', margin: 4 }, new go.Binding('text', 'text')),
        $(go.Shape, 'Rectangle', { fill: '#f3f4f6', stroke: '#d1d5db', strokeDashArray: [4,2], width: 120, height: 80 })
      )
    );

    return palette;
  }

  public myDiagram!: go.Diagram;

  public diagramModelChange = (changes: go.IncrementalData) => {
    if (changes) {
      this.state.skipsDiagramUpdate = true;
      
      // Auto-Guardado Local y Multijugador (Debounce Anti-Lag 300ms)
      if ((this as any).syncTimeout) {
        clearTimeout((this as any).syncTimeout);
      }
      (this as any).syncTimeout = setTimeout(() => {
        
        // Anti-Lag: Extraer el estado real de GoJS solo al final del movimiento
        if (this.myDiagram) {
           const modelJson = JSON.parse(this.myDiagram.model.toJson());
           this.state.diagramNodeData = modelJson.nodeDataArray;
           this.state.diagramLinkData = modelJson.linkDataArray;
        }

        // Impacto en disco 1 sola vez por movimiento
        localStorage.setItem('workflow-nodes', JSON.stringify(this.state.diagramNodeData));
        localStorage.setItem('workflow-links', JSON.stringify(this.state.diagramLinkData));

        // Push al servidor
        this.wsService.publishWorkflowChange({
          clientId: this.clientId,
          name: this.policyName,
          nodes: this.state.diagramNodeData,
          links: this.state.diagramLinkData,
          onlineCount: 2
        });
      }, 300);
    }
  };

  // Evento del Panel Izquierdo (FormBuilder)
  onFormSchemaUpdated(schema: any) {
    if(this.selectedNode) {
        // Debemos inyectarlo en el DataArray para que sea exportable al guardar
        const nodeData = this.state.diagramNodeData.find(d => d.key === this.selectedNode.id);
        if(nodeData) {
          nodeData['formSchema'] = schema;
        }
    }
  }

  saveWorkflow() {
    localStorage.setItem('workflow-nodes', JSON.stringify(this.state.diagramNodeData));
    localStorage.setItem('workflow-links', JSON.stringify(this.state.diagramLinkData));
    localStorage.setItem('workflow-name', this.policyName);
    
    console.log("=== EXPORTACIÓN UML 2.5 ===");
    console.log("Nodes:", JSON.stringify(this.state.diagramNodeData, null, 2));
    console.log("Links:", JSON.stringify(this.state.diagramLinkData, null, 2));
    alert("Diagrama y Datos Guardados permanentemente en tu LocalStorage. Ahora al pulsar F5 (Refrescar) todo seguirá en su lugar.");
  }

  logout() {
    this.router.navigate(['/login']);
  }
}
