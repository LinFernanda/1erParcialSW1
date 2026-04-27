package com.example.demo.controller;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Controller
public class WorkflowController {

    private static final ConcurrentHashMap<String, String> usuariosConectados = new ConcurrentHashMap<>();
    private static final AtomicInteger contadorUsuarios = new AtomicInteger(0);

    private final SimpMessagingTemplate messagingTemplate;

    public WorkflowController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/workflow/update")
    @SendTo("/topic/workflow")
    public String broadcastWorkflowUpdate(String payload) {
        return payload;
    }

    @MessageMapping("/workflow/join")
    public void handleJoin(String payload) {
        try {
            String clientId = extractValue(payload, "clientId");
            String userName = extractValue(payload, "userName");
            
            if (clientId != null && !usuariosConectados.containsKey(clientId)) {
                usuariosConectados.put(clientId, userName);
                int count = usuariosConectados.size();
                
                String notificacion = String.format(
                    "{\"type\":\"USERS_UPDATE\",\"onlineCount\":%d,\"usernames\":%s}",
                    count,
                    usuariosConectados.values().toString().replace(" ", "")
                );
                
                messagingTemplate.convertAndSend("/topic/workflow", notificacion);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @MessageMapping("/workflow/leave")
    public void handleLeave(String payload) {
        try {
            String clientId = extractValue(payload, "clientId");
            
            if (clientId != null) {
                usuariosConectados.remove(clientId);
                int count = usuariosConectados.size();
                
                String notificacion = String.format(
                    "{\"type\":\"USERS_UPDATE\",\"onlineCount\":%d,\"usernames\":%s}",
                    count,
                    usuariosConectados.values().toString().replace(" ", "")
                );
                
                messagingTemplate.convertAndSend("/topic/workflow", notificacion);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private String extractValue(String json, String key) {
        try {
            if (json.contains("\"" + key + "\"")) {
                int start = json.indexOf("\"" + key + "\"") + key.length() + 3;
                int end = json.indexOf(",", start);
                if (end == -1) end = json.indexOf("}", start);
                if (end > start) {
                    return json.substring(start, end).replace("\"", "").trim();
                }
            }
        } catch (Exception e) {
            // ignore
        }
        return null;
    }
}
