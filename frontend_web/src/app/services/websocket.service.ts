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
        // console.log(new Date(), msg);
      },
      heartbeatIncoming: 0,
      heartbeatOutgoing: 20000,
      reconnectDelay: 2000,
    });

    this.rxStomp.activate();
  }

  // Método para publicar un nuevo JSON Delta al Topic
  public publishWorkflowChange(payload: any) {
    this.rxStomp.publish({
      destination: '/app/workflow/update',
      body: JSON.stringify(payload)
    } as any);
  }

  // Escuchar cuando el modelo cambia
  public getWorkflowUpdates() {
    return this.rxStomp.watch('/topic/workflow');
  }
}
