package com.example.demo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Configuración de WebSocket con STOMP para comunicación en tiempo real.
 *
 * - El frontend se conecta al endpoint "/ws".
 * - Se suscribe a destinos bajo "/topic/" para recibir actualizaciones.
 * - Envía mensajes a destinos bajo "/app/".
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Habilita un broker simple en memoria para enviar mensajes a los clientes
        // Los clientes se suscriben a destinos que empiecen con "/topic"
        config.enableSimpleBroker("/topic");

        // Los mensajes enviados desde el cliente al servidor usan el prefijo "/app"
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Endpoint al que el frontend se conecta vía WebSocket
        // withSockJS() proporciona fallback para navegadores que no soportan WebSocket
        // nativo
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }
}
