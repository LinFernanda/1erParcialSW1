import { Injectable } from '@angular/core';
import { RxStomp } from '@stomp/rx-stomp';
// @ts-ignore
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {
  public rxStomp: RxStomp;

  constructor() {
    this.rxStomp = new RxStomp();
    this.rxStomp.configure({
      webSocketFactory: () => new (SockJS as any)('http://localhost:8080/ws'),
      debug: (msg: string) => {
        console.log('WS:', msg);
      },
      heartbeatIncoming: 0,
      heartbeatOutgoing: 20000,
      reconnectDelay: 2000,
    });

    this.rxStomp.activate();
  }

  public joinSession(clientId: string, userName: string) {
    this.rxStomp.publish({
      destination: '/app/workflow/join',
      body: JSON.stringify({ clientId, userName })
    } as any);
  }

  public leaveSession(clientId: string, userName: string) {
    this.rxStomp.publish({
      destination: '/app/workflow/leave',
      body: JSON.stringify({ clientId, userName })
    } as any);
  }

  public publishWorkflowChange(payload: any) {
    this.rxStomp.publish({
      destination: '/app/workflow/update',
      body: JSON.stringify(payload)
    } as any);
  }

  public getWorkflowUpdates() {
    return this.rxStomp.watch('/topic/workflow');
  }

  // ── Suscripciones de Trámites en tiempo real ──
  public getTramiteUpdates() {
    return this.rxStomp.watch('/topic/tramites');
  }

  public getTramiteNuevo() {
    return this.rxStomp.watch('/topic/tramites/nuevo');
  }

  public getTramiteEstado() {
    return this.rxStomp.watch('/topic/tramites/estado');
  }

  public getTramiteDerivacion() {
    return this.rxStomp.watch('/topic/tramites/derivacion');
  }

  public getTramiteEliminado() {
    return this.rxStomp.watch('/topic/tramites/eliminado');
  }
}
