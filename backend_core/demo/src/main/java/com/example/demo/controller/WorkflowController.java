package com.example.demo.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class WorkflowController {

    /**
     * Endpoint STOMP: Recibe paquetes de GoJS desde /app/workflow/update
     * y los re-transmite a la sala pública /topic/workflow
     */
    @MessageMapping("/workflow/update")
    @SendTo("/topic/workflow")
    public String broadcastWorkflowUpdate(String payload) {
        // Todo: Aquí eventualmente guardaremos este modelo final de GoJS en MongoDB.
        // Pero primariamente actúa como un "Repeater" en tiempo real para todos los demás clientes (Multijugador).
        return payload;
    }
}
