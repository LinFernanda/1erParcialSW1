package com.example.demo.service;

import com.example.demo.model.Tramite;
import com.example.demo.repository.TramiteRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Servicio que contiene la lógica de negocio para la gestión de trámites.
 * Emite eventos WebSocket cada vez que un trámite es creado, actualizado o eliminado.
 */
@Service
public class TramiteService {

    private final TramiteRepository tramiteRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public TramiteService(TramiteRepository tramiteRepository,
                          SimpMessagingTemplate messagingTemplate) {
        this.tramiteRepository = tramiteRepository;
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Obtiene todos los trámites.
     */
    public List<Tramite> obtenerTodos() {
        return tramiteRepository.findAll();
    }

    /**
     * Obtiene un trámite por su ID.
     */
    public Optional<Tramite> obtenerPorId(String id) {
        return tramiteRepository.findById(id);
    }

    /**
     * Obtiene trámites filtrados por estado.
     */
    public List<Tramite> obtenerPorEstado(String estado) {
        return tramiteRepository.findByEstado(estado);
    }

    /**
     * Obtiene trámites filtrados por solicitante.
     */
    public List<Tramite> obtenerPorSolicitante(String solicitante) {
        return tramiteRepository.findBySolicitante(solicitante);
    }

    /**
     * Crea un nuevo trámite y emite evento WebSocket.
     */
    public Tramite crear(Tramite tramite) {
        tramite.setFechaCreacion(LocalDateTime.now());
        tramite.setFechaActualizacion(LocalDateTime.now());
        if (tramite.getEstado() == null) {
            tramite.setEstado("PENDIENTE");
        }

        Tramite guardado = tramiteRepository.save(tramite);

        // Emitir evento en tiempo real
        messagingTemplate.convertAndSend("/topic/tramites", guardado);
        messagingTemplate.convertAndSend("/topic/tramites/nuevo", guardado);

        return guardado;
    }

    /**
     * Actualiza un trámite existente y emite evento WebSocket.
     */
    public Optional<Tramite> actualizar(String id, Tramite tramiteActualizado) {
        return tramiteRepository.findById(id).map(tramiteExistente -> {
            if (tramiteActualizado.getTitulo() != null) {
                tramiteExistente.setTitulo(tramiteActualizado.getTitulo());
            }
            if (tramiteActualizado.getDescripcion() != null) {
                tramiteExistente.setDescripcion(tramiteActualizado.getDescripcion());
            }
            if (tramiteActualizado.getEstado() != null) {
                tramiteExistente.setEstado(tramiteActualizado.getEstado());
            }
            if (tramiteActualizado.getCategoria() != null) {
                tramiteExistente.setCategoria(tramiteActualizado.getCategoria());
            }
            if (tramiteActualizado.getPrioridad() != null) {
                tramiteExistente.setPrioridad(tramiteActualizado.getPrioridad());
            }
            if (tramiteActualizado.getObservaciones() != null) {
                tramiteExistente.setObservaciones(tramiteActualizado.getObservaciones());
            }
            tramiteExistente.setFechaActualizacion(LocalDateTime.now());

            Tramite guardado = tramiteRepository.save(tramiteExistente);

            // Emitir evento en tiempo real
            messagingTemplate.convertAndSend("/topic/tramites", guardado);
            messagingTemplate.convertAndSend("/topic/tramites/estado", guardado);

            return guardado;
        });
    }

    /**
     * Cambia únicamente el estado de un trámite y emite evento WebSocket.
     */
    public Optional<Tramite> cambiarEstado(String id, String nuevoEstado) {
        return tramiteRepository.findById(id).map(tramite -> {
            tramite.setEstado(nuevoEstado);
            tramite.setFechaActualizacion(LocalDateTime.now());

            Tramite guardado = tramiteRepository.save(tramite);

            // Emitir evento específico de cambio de estado
            messagingTemplate.convertAndSend("/topic/tramites/estado", guardado);
            messagingTemplate.convertAndSend("/topic/tramites", guardado);

            return guardado;
        });
    }

    /**
     * Elimina un trámite por su ID y emite evento WebSocket.
     */
    public boolean eliminar(String id) {
        if (tramiteRepository.existsById(id)) {
            tramiteRepository.deleteById(id);

            // Emitir evento de eliminación
            messagingTemplate.convertAndSend("/topic/tramites/eliminado", id);

            return true;
        }
        return false;
    }
}
