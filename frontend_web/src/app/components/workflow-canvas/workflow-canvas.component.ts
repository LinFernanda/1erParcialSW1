import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

// ── Interfaces de datos internos ──
export interface WfNode {
  key: number;
  category: string;   // Start | Action | Decision | Fork | End
  text: string;
  x: number;
  y: number;
  group?: number;      // key del grupo (swimlane)
  formSchema?: any;
}

export interface WfLink {
  from: number;
  to: number;
}

export interface WfGroup {
  key: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isGroup: true;
}

export interface WfModel {
  class: string;
  nodeDataArray: (WfNode | WfGroup)[];
  linkDataArray: WfLink[];
}

@Component({
  selector: 'app-workflow-canvas',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="canvas-wrapper"
         (dragover)="onDragOver($event)"
         (drop)="onDrop($event)">
      <svg #svgCanvas
           [attr.viewBox]="viewBox"
           class="diagram-svg"
           (mousedown)="onSvgMouseDown($event)"
           (mousemove)="onSvgMouseMove($event)"
           (mouseup)="onSvgMouseUp($event)"
           (wheel)="onWheel($event)">

        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7"
                  refX="10" refY="3.5" orient="auto" markerUnits="strokeWidth">
            <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8"/>
          </marker>
          <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1" dy="2" stdDeviation="3" flood-opacity="0.12"/>
          </filter>
        </defs>

        <!-- Swimlane Groups -->
        <g *ngFor="let g of groups; trackBy: trackByKey">
          <!-- Fondo principal del grupo -->
          <rect [attr.x]="g.x" [attr.y]="g.y"
                [attr.width]="g.width" [attr.height]="g.height"
                rx="10" fill="#f0f9ff" stroke="#93c5fd" stroke-width="1.5" stroke-dasharray="6 3"
                (mousedown)="onGroupMouseDown($event, g)"
                [class.selected-group]="selectedGroupKey === g.key"
                style="cursor: move"/>
          <!-- Barra lateral azul del departamento -->
          <rect [attr.x]="g.x" [attr.y]="g.y"
                width="36" [attr.height]="g.height"
                rx="10" fill="#3b82f6"
                (mousedown)="onGroupMouseDown($event, g)"
                style="cursor: move"/>
          <!-- Nombre vertical -->
          <text [attr.x]="g.x + 18" [attr.y]="g.y + g.height / 2"
                text-anchor="middle" fill="white"
                font-size="13" font-weight="700" font-family="Inter, sans-serif"
                [attr.transform]="'rotate(-90, ' + (g.x + 18) + ', ' + (g.y + g.height / 2) + ')'"
                style="pointer-events: none">
            {{ g.text }}
          </text>
          <!-- Handle de redimensionar: esquina inferior-derecha -->
          <rect *ngIf="selectedGroupKey === g.key"
                [attr.x]="g.x + g.width - 14" [attr.y]="g.y + g.height - 14"
                width="14" height="14" rx="3"
                fill="#3b82f6" stroke="white" stroke-width="1.5"
                style="cursor: nwse-resize"
                (mousedown)="onResizeMouseDown($event, g, 'se')"/>
          <!-- Handle: borde derecho -->
          <rect *ngIf="selectedGroupKey === g.key"
                [attr.x]="g.x + g.width - 6" [attr.y]="g.y + g.height / 2 - 20"
                width="6" height="40" rx="3"
                fill="#3b82f6" stroke="white" stroke-width="1"
                style="cursor: ew-resize"
                (mousedown)="onResizeMouseDown($event, g, 'e')"/>
          <!-- Handle: borde inferior -->
          <rect *ngIf="selectedGroupKey === g.key"
                [attr.x]="g.x + g.width / 2 - 20" [attr.y]="g.y + g.height - 6"
                width="40" height="6" rx="3"
                fill="#3b82f6" stroke="white" stroke-width="1"
                style="cursor: ns-resize"
                (mousedown)="onResizeMouseDown($event, g, 's')"/>
        </g>

        <!-- Links -->
        <g *ngFor="let link of links; trackBy: trackByLink">
          <path [attr.d]="getLinkPath(link)"
                stroke="#94a3b8" stroke-width="2" fill="none"
                marker-end="url(#arrowhead)"/>
        </g>

        <!-- Link en progreso -->
        <line *ngIf="isLinking && linkStartNode !== null"
              [attr.x1]="getNodeCx(linkStartNode)"
              [attr.y1]="getNodeCy(linkStartNode)"
              [attr.x2]="linkMouseX" [attr.y2]="linkMouseY"
              stroke="#6366f1" stroke-width="2.5" stroke-dasharray="8 4"
              marker-end="url(#arrowhead)"/>

        <!-- Glow en nodos destino mientras se arrastra un link -->
        <g *ngIf="isLinking">
          <circle *ngFor="let node of nodes"
                  [attr.cx]="node.x" [attr.cy]="node.y"
                  [attr.r]="isNearNode(node) ? 32 : 26"
                  [attr.fill]="isNearNode(node) ? 'rgba(34,197,94,0.25)' : 'rgba(99,102,241,0.08)'"
                  [attr.stroke]="isNearNode(node) ? '#22c55e' : '#6366f1'"
                  [attr.stroke-width]="isNearNode(node) ? 3 : 1"
                  stroke-dasharray="4 3"
                  style="pointer-events: none; transition: all 0.15s"/>
        </g>

        <!-- Nodes -->
        <g *ngFor="let node of nodes; trackBy: trackByKey">

          <!-- START node -->
          <g *ngIf="node.category === 'Start'" (mousedown)="onNodeMouseDown($event, node)">
            <circle [attr.cx]="node.x" [attr.cy]="node.y" r="22"
                    fill="#1e293b" stroke="#334155" stroke-width="2" filter="url(#dropShadow)"
                    [class.selected-node]="selectedNodeKey === node.key"
                    style="cursor: move"/>
            <text [attr.x]="node.x" [attr.y]="node.y + 5"
                  text-anchor="middle" fill="white" font-size="14" style="pointer-events: none">▶</text>
          </g>

          <!-- END node -->
          <g *ngIf="node.category === 'End'" (mousedown)="onNodeMouseDown($event, node)">
            <circle [attr.cx]="node.x" [attr.cy]="node.y" r="22"
                    fill="white" stroke="#1e293b" stroke-width="4" filter="url(#dropShadow)"
                    [class.selected-node]="selectedNodeKey === node.key"
                    style="cursor: move"/>
            <circle [attr.cx]="node.x" [attr.cy]="node.y" r="12"
                    fill="#1e293b" style="pointer-events: none"/>
          </g>

          <!-- ACTION node -->
          <g *ngIf="node.category === 'Action'" (mousedown)="onNodeMouseDown($event, node)">
            <rect [attr.x]="node.x - 70" [attr.y]="node.y - 22"
                  width="140" height="44" rx="10"
                  fill="white" stroke="#6366f1" stroke-width="2" filter="url(#dropShadow)"
                  [class.selected-node]="selectedNodeKey === node.key"
                  style="cursor: move"/>
            <text [attr.x]="node.x" [attr.y]="node.y + 5"
                  text-anchor="middle" fill="#1f2937" font-size="13" font-weight="600"
                  font-family="Inter, sans-serif" style="pointer-events: none">
              {{ node.text }}
            </text>
          </g>

          <!-- DECISION node -->
          <g *ngIf="node.category === 'Decision'" (mousedown)="onNodeMouseDown($event, node)">
            <polygon [attr.points]="getDiamondPoints(node.x, node.y, 40)"
                     fill="#fef3c7" stroke="#d97706" stroke-width="2" filter="url(#dropShadow)"
                     [class.selected-node]="selectedNodeKey === node.key"
                     style="cursor: move"/>
            <text [attr.x]="node.x" [attr.y]="node.y + 5"
                  text-anchor="middle" fill="#92400e" font-size="20" font-weight="700"
                  style="pointer-events: none">?</text>
          </g>

          <!-- FORK node -->
          <g *ngIf="node.category === 'Fork'" (mousedown)="onNodeMouseDown($event, node)">
            <rect [attr.x]="node.x - 4" [attr.y]="node.y - 40"
                  width="8" height="80" rx="4"
                  fill="#111827" filter="url(#dropShadow)"
                  [class.selected-node]="selectedNodeKey === node.key"
                  style="cursor: move"/>
          </g>

          <!-- ═══ PUERTOS DE CONEXIÓN (4 lados) ═══ -->
          <!-- Derecha -->
          <circle *ngIf="selectedNodeKey === node.key || isLinking"
                  [attr.cx]="getPortPos(node, 'right').x" [attr.cy]="getPortPos(node, 'right').y"
                  r="8" class="port-circle"
                  (mousedown)="startLink($event, node.key)"/>
          <!-- Izquierda -->
          <circle *ngIf="selectedNodeKey === node.key || isLinking"
                  [attr.cx]="getPortPos(node, 'left').x" [attr.cy]="getPortPos(node, 'left').y"
                  r="8" class="port-circle"
                  (mousedown)="startLink($event, node.key)"/>
          <!-- Arriba -->
          <circle *ngIf="selectedNodeKey === node.key || isLinking"
                  [attr.cx]="getPortPos(node, 'top').x" [attr.cy]="getPortPos(node, 'top').y"
                  r="8" class="port-circle"
                  (mousedown)="startLink($event, node.key)"/>
          <!-- Abajo -->
          <circle *ngIf="selectedNodeKey === node.key || isLinking"
                  [attr.cx]="getPortPos(node, 'bottom').x" [attr.cy]="getPortPos(node, 'bottom').y"
                  r="8" class="port-circle"
                  (mousedown)="startLink($event, node.key)"/>
        </g>

      </svg>
    </div>
  `,
  styles: [`
    .canvas-wrapper {
      width: 100%; height: 100%; position: relative; overflow: hidden;
    }
    .diagram-svg {
      width: 100%; height: 100%;
      background-color: #f1f5f9;
      background-image: radial-gradient(#cbd5e1 1.5px, transparent 1.5px), radial-gradient(#cbd5e1 1.5px, #f1f5f9 1.5px);
      background-size: 30px 30px;
      background-position: 0 0, 15px 15px;
    }
    .selected-node { stroke: #6366f1 !important; stroke-width: 3 !important; }
    .selected-group { stroke: #3b82f6 !important; stroke-width: 3 !important; stroke-dasharray: none !important; }
    .port-circle {
      fill: #6366f1; stroke: white; stroke-width: 2;
      cursor: crosshair; opacity: 0.7; transition: all 0.15s;
    }
    .port-circle:hover {
      opacity: 1; r: 10; fill: #4f46e5;
    }
  `]
})
export class WorkflowCanvasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('svgCanvas', { static: true }) svgCanvas!: ElementRef<SVGSVGElement>;

  @Input()
  set modelData(data: string) {
    if (data) {
      try {
        const parsed: WfModel = JSON.parse(data);
        this.nodes = (parsed.nodeDataArray || []).filter((n: any) => !n.isGroup) as WfNode[];
        this.groups = (parsed.nodeDataArray || []).filter((n: any) => n.isGroup) as unknown as WfGroup[];
        this.links = parsed.linkDataArray || [];
      } catch { }
    }
  }

  @Output() modelChanged = new EventEmitter<string>();
  @Output() nodeSelected = new EventEmitter<any>();

  nodes: WfNode[] = [];
  links: WfLink[] = [];
  groups: WfGroup[] = [];

  // Estado de interacción
  private dragging = false;
  private dragTarget: WfNode | WfGroup | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  // Estado de redimensionamiento
  private isResizing = false;
  private resizeTarget: WfGroup | null = null;
  private resizeDirection: string = '';  // 'se' | 'e' | 's'
  private resizeStartX = 0;
  private resizeStartY = 0;
  private resizeStartW = 0;
  private resizeStartH = 0;

  isLinking = false;
  linkStartNode: number | null = null;
  linkMouseX = 0;
  linkMouseY = 0;

  selectedNodeKey: number | null = null;
  selectedGroupKey: number | null = null;

  // Pan / zoom
  private panX = 0;
  private panY = 0;
  private zoom = 1;
  private isPanning = false;
  private panStartX = 0;
  private panStartY = 0;

  private nextKey = 100;

  get viewBox(): string {
    const w = 1200 / this.zoom;
    const h = 800 / this.zoom;
    return `${this.panX} ${this.panY} ${w} ${h}`;
  }

  ngAfterViewInit() { }
  ngOnDestroy() { }

  // ── Coordenadas SVG ──
  private svgPoint(e: MouseEvent): { x: number; y: number } {
    const svg = this.svgCanvas.nativeElement;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM()!;
    const svgP = pt.matrixTransform(ctm.inverse());
    return { x: svgP.x, y: svgP.y };
  }

  // ── Drag & Drop desde paleta ──
  onDragOver(e: DragEvent) { e.preventDefault(); }

  onDrop(e: DragEvent) {
    e.preventDefault();
    const data = e.dataTransfer?.getData('text/plain');
    if (!data) return;
    try {
      const item = JSON.parse(data);
      const svg = this.svgCanvas.nativeElement;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const svgP = pt.matrixTransform(svg.getScreenCTM()!.inverse());

      if (item.isGroup) {
        const grp: WfGroup = {
          key: this.nextKey++, text: item.text || 'Departamento',
          x: svgP.x - 300, y: svgP.y - 200,
          width: 600, height: 400, isGroup: true
        };
        this.groups.push(grp);
      } else {
        const node: WfNode = {
          key: this.nextKey++, category: item.category,
          text: item.text || item.category,
          x: svgP.x, y: svgP.y
        };
        // Detectar si cae dentro de un grupo
        const parentGroup = this.groups.find(g =>
          svgP.x >= g.x && svgP.x <= g.x + g.width &&
          svgP.y >= g.y && svgP.y <= g.y + g.height
        );
        if (parentGroup) node.group = parentGroup.key;
        this.nodes.push(node);
      }
      this.emitModel();
    } catch { }
  }

  // ── Nodo mousedown ──
  onNodeMouseDown(e: MouseEvent, node: WfNode) {
    e.stopPropagation();
    if (this.isLinking) return;
    this.dragging = true;
    this.dragTarget = node;
    const p = this.svgPoint(e);
    this.dragOffsetX = p.x - node.x;
    this.dragOffsetY = p.y - node.y;

    this.selectedNodeKey = node.key;
    this.selectedGroupKey = null;
    this.nodeSelected.emit({ ...node });
  }

  // ── Grupo mousedown ──
  onGroupMouseDown(e: MouseEvent, grp: WfGroup) {
    e.stopPropagation();
    if (this.isLinking) return;
    this.dragging = true;
    this.dragTarget = grp;
    const p = this.svgPoint(e);
    this.dragOffsetX = p.x - grp.x;
    this.dragOffsetY = p.y - grp.y;

    this.selectedGroupKey = grp.key;
    this.selectedNodeKey = null;
    this.nodeSelected.emit({ ...grp, isGroup: true });
  }

  // ── Redimensionamiento de grupo ──
  onResizeMouseDown(e: MouseEvent, grp: WfGroup, direction: string) {
    e.stopPropagation();
    this.isResizing = true;
    this.resizeTarget = grp;
    this.resizeDirection = direction;
    const p = this.svgPoint(e);
    this.resizeStartX = p.x;
    this.resizeStartY = p.y;
    this.resizeStartW = grp.width;
    this.resizeStartH = grp.height;

    this.selectedGroupKey = grp.key;
    this.selectedNodeKey = null;
    this.nodeSelected.emit({ ...grp, isGroup: true });
  }

  // ── SVG global mouse ──
  onSvgMouseDown(e: MouseEvent) {
    if (this.isLinking || this.isResizing) return;
    if (!this.dragging) {
      // Pan
      this.isPanning = true;
      this.panStartX = e.clientX;
      this.panStartY = e.clientY;
    }
  }

  onSvgMouseMove(e: MouseEvent) {
    if (this.isLinking) {
      const p = this.svgPoint(e);
      this.linkMouseX = p.x;
      this.linkMouseY = p.y;
      return;
    }
    // Redimensionamiento
    if (this.isResizing && this.resizeTarget) {
      const p = this.svgPoint(e);
      const dx = p.x - this.resizeStartX;
      const dy = p.y - this.resizeStartY;
      const minW = 200;
      const minH = 150;
      if (this.resizeDirection === 'se' || this.resizeDirection === 'e') {
        this.resizeTarget.width = Math.max(minW, this.resizeStartW + dx);
      }
      if (this.resizeDirection === 'se' || this.resizeDirection === 's') {
        this.resizeTarget.height = Math.max(minH, this.resizeStartH + dy);
      }
      return;
    }
    if (this.dragging && this.dragTarget) {
      const p = this.svgPoint(e);
      if ('category' in this.dragTarget) {
        // Es nodo
        (this.dragTarget as WfNode).x = p.x - this.dragOffsetX;
        (this.dragTarget as WfNode).y = p.y - this.dragOffsetY;
      } else {
        // Es grupo
        const oldX = (this.dragTarget as WfGroup).x;
        const oldY = (this.dragTarget as WfGroup).y;
        const newX = p.x - this.dragOffsetX;
        const newY = p.y - this.dragOffsetY;
        const dx = newX - oldX;
        const dy = newY - oldY;
        (this.dragTarget as WfGroup).x = newX;
        (this.dragTarget as WfGroup).y = newY;
        // Mover nodos hijos
        const gKey = (this.dragTarget as WfGroup).key;
        this.nodes.filter(n => n.group === gKey).forEach(n => { n.x += dx; n.y += dy; });
      }
    } else if (this.isPanning) {
      const dx = (e.clientX - this.panStartX) / this.zoom;
      const dy = (e.clientY - this.panStartY) / this.zoom;
      this.panX -= dx;
      this.panY -= dy;
      this.panStartX = e.clientX;
      this.panStartY = e.clientY;
    }
  }

  onSvgMouseUp(e: MouseEvent) {
    // Finalizar redimensionamiento
    if (this.isResizing) {
      this.isResizing = false;
      this.resizeTarget = null;
      this.emitModel();
      return;
    }
    if (this.isLinking) {
      // Buscar si soltamos sobre un nodo
      const p = this.svgPoint(e);
      const target = this.nodes.find(n => {
        const dx = n.x - p.x;
        const dy = n.y - p.y;
        return Math.sqrt(dx * dx + dy * dy) < 55;
      });
      if (target && target.key !== this.linkStartNode) {
        this.links.push({ from: this.linkStartNode!, to: target.key });
        this.emitModel();
      }
      this.isLinking = false;
      this.linkStartNode = null;
      return;
    }
    if (this.dragging) {
      // Reasignar grupo si nodo cae en uno
      if (this.dragTarget && 'category' in this.dragTarget) {
        const node = this.dragTarget as WfNode;
        const parentGroup = this.groups.find(g =>
          node.x >= g.x && node.x <= g.x + g.width &&
          node.y >= g.y && node.y <= g.y + g.height
        );
        node.group = parentGroup ? parentGroup.key : undefined;
        // Auto-expandir el grupo si el nodo está cerca del borde
        if (node.group !== undefined) {
          const grp = this.groups.find(g => g.key === node.group);
          if (grp) this.autoExpandGroup(grp);
        }
      }
      this.emitModel();
    }
    this.dragging = false;
    this.dragTarget = null;
    this.isPanning = false;
  }

  // ── Auto-expandir grupo si nodos están cerca del borde ──
  private autoExpandGroup(grp: WfGroup) {
    const padding = 60;
    const children = this.nodes.filter(n => n.group === grp.key);
    if (children.length === 0) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    children.forEach(n => {
      minX = Math.min(minX, n.x - 80);
      minY = Math.min(minY, n.y - 50);
      maxX = Math.max(maxX, n.x + 80);
      maxY = Math.max(maxY, n.y + 50);
    });

    const neededLeft = grp.x + 40; // espacio de la barra lateral
    const neededRight = maxX + padding;
    const neededBottom = maxY + padding;
    const neededTop = minY - padding;

    if (neededTop < grp.y) {
      const diff = grp.y - neededTop;
      grp.y = neededTop;
      grp.height += diff;
    }
    if (neededLeft > minX - padding) {
      // No mover x por la barra lateral, solo expandir si es necesario
    }
    if (neededRight > grp.x + grp.width) {
      grp.width = neededRight - grp.x;
    }
    if (neededBottom > grp.y + grp.height) {
      grp.height = neededBottom - grp.y;
    }
  }

  // ── Crear enlace ──
  startLink(e: MouseEvent, nodeKey: number) {
    e.stopPropagation();
    this.isLinking = true;
    this.linkStartNode = nodeKey;
    const p = this.svgPoint(e);
    this.linkMouseX = p.x;
    this.linkMouseY = p.y;
  }

  // ── Zoom ──
  onWheel(e: WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.95 : 1.05;
    this.zoom = Math.max(0.3, Math.min(3, this.zoom * delta));
  }

  // ── Helpers de renderizado ──
  getNodeCx(key: number): number {
    const n = this.nodes.find(nd => nd.key === key);
    return n ? n.x : 0;
  }
  getNodeCy(key: number): number {
    const n = this.nodes.find(nd => nd.key === key);
    return n ? n.y : 0;
  }
  getDiamondPoints(cx: number, cy: number, r: number): string {
    return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  }

  // ── Posiciones de puertos en 4 direcciones ──
  getPortPos(node: WfNode, side: string): { x: number; y: number } {
    const offsets: Record<string, Record<string, { dx: number; dy: number }>> = {
      Start:    { right: { dx: 24, dy: 0 }, left: { dx: -24, dy: 0 }, top: { dx: 0, dy: -24 }, bottom: { dx: 0, dy: 24 } },
      End:      { right: { dx: 24, dy: 0 }, left: { dx: -24, dy: 0 }, top: { dx: 0, dy: -24 }, bottom: { dx: 0, dy: 24 } },
      Action:   { right: { dx: 75, dy: 0 }, left: { dx: -75, dy: 0 }, top: { dx: 0, dy: -26 }, bottom: { dx: 0, dy: 26 } },
      Decision: { right: { dx: 44, dy: 0 }, left: { dx: -44, dy: 0 }, top: { dx: 0, dy: -44 }, bottom: { dx: 0, dy: 44 } },
      Fork:     { right: { dx: 10, dy: 0 }, left: { dx: -10, dy: 0 }, top: { dx: 0, dy: -44 }, bottom: { dx: 0, dy: 44 } },
    };
    const cat = offsets[node.category] || offsets['Action'];
    const o = cat[side] || { dx: 0, dy: 0 };
    return { x: node.x + o.dx, y: node.y + o.dy };
  }

  // ── Detección de proximidad al arrastrar un enlace ──
  isNearNode(node: WfNode): boolean {
    if (!this.isLinking || node.key === this.linkStartNode) return false;
    const dx = node.x - this.linkMouseX;
    const dy = node.y - this.linkMouseY;
    return Math.sqrt(dx * dx + dy * dy) < 55;
  }

  // ── Ruta SVG curvada para los links ──
  getLinkPath(link: WfLink): string {
    const x1 = this.getNodeCx(link.from);
    const y1 = this.getNodeCy(link.from);
    const x2 = this.getNodeCx(link.to);
    const y2 = this.getNodeCy(link.to);
    // Curva Bézier suave
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const offset = Math.min(dx, dy) * 0.3;
    // Si es más horizontal, curvar verticalmente y viceversa
    if (dx > dy) {
      return `M${x1},${y1} C${x1 + offset},${y1} ${x2 - offset},${y2} ${x2},${y2}`;
    } else {
      return `M${x1},${y1} C${x1},${y1 + offset} ${x2},${y2 - offset} ${x2},${y2}`;
    }
  }

  trackByKey(_i: number, item: any) { return item.key; }
  trackByLink(_i: number, item: WfLink) { return `${item.from}-${item.to}`; }

  // ── Serialización ──
  private emitModel() {
    const allItems: any[] = [
      ...this.groups.map(g => ({ ...g })),
      ...this.nodes.map(n => ({ ...n }))
    ];
    const model: WfModel = {
      class: 'GraphLinksModel',
      nodeDataArray: allItems,
      linkDataArray: [...this.links]
    };
    this.modelChanged.emit(JSON.stringify(model));
  }

  // Método público para acceso externo
  public getModelJson(): string {
    const allItems: any[] = [
      ...this.groups.map(g => ({ ...g })),
      ...this.nodes.map(n => ({ ...n }))
    ];
    return JSON.stringify({
      class: 'GraphLinksModel',
      nodeDataArray: allItems,
      linkDataArray: [...this.links]
    });
  }

  // ── Eliminar nodo seleccionado ──
  public deleteSelected() {
    if (this.selectedNodeKey !== null) {
      this.nodes = this.nodes.filter(n => n.key !== this.selectedNodeKey);
      this.links = this.links.filter(l => l.from !== this.selectedNodeKey && l.to !== this.selectedNodeKey);
      this.selectedNodeKey = null;
      this.nodeSelected.emit(null);
      this.emitModel();
    } else if (this.selectedGroupKey !== null) {
      // Desasociar nodos del grupo
      this.nodes.forEach(n => { if (n.group === this.selectedGroupKey) n.group = undefined; });
      this.groups = this.groups.filter(g => g.key !== this.selectedGroupKey);
      this.selectedGroupKey = null;
      this.nodeSelected.emit(null);
      this.emitModel();
    }
  }

  // ── Actualizar datos de un nodo desde el exterior (ej: formSchema) ──
  public updateNodeData(nodeKey: number, data: Partial<WfNode>) {
    const node = this.nodes.find(n => n.key === nodeKey);
    if (node) {
      Object.assign(node, data);
      this.emitModel();
    }
  }
}