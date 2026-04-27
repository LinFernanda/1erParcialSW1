package com.example.demo.service;

import com.example.demo.model.*;
import com.example.demo.repository.TramiteInstanciaRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Servicio que contiene la lógica de negocio para la gestión de trámites.
 * Emite eventos WebSocket cada vez que un trámite es creado, actualizado o eliminado.
 * Integra el motor de flujos para determinar automáticamente los siguientes pasos.
 */
@Service
public class TramiteService {

    private final TramiteInstanciaRepository tramiteRepository;
    private final WorkflowEngineService flujoService;
    private final SimpMessagingTemplate messagingTemplate;

    public TramiteService(TramiteInstanciaRepository tramiteRepository,
                          WorkflowEngineService flujoService,
                          SimpMessagingTemplate messagingTemplate) {
        this.tramiteRepository = tramiteRepository;
        this.flujoService = flujoService;
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Obtiene todos los trámites.
     */
    public List<TramiteInstancia> obtenerTodos() {
        return tramiteRepository.findAll();
    }

    /**
     * Obtiene un trámite por su ID.
     */
    public Optional<TramiteInstancia> obtenerPorId(String id) {
        return tramiteRepository.findById(id);
    }

    /**
     * Obtiene trámites filtrados por estado.
     */
    public List<TramiteInstancia> obtenerPorEstado(String estado) {
        return tramiteRepository.findByEstado(estado);
    }

    /**
     * Obtiene trámites filtrados por solicitante.
     */
    public List<TramiteInstancia> obtenerPorSolicitante(String solicitante) {
        return tramiteRepository.findBySolicitante(solicitante);
    }

    /**
     * Crea un nuevo trámite y emite evento WebSocket.
     */
    public TramiteInstancia crear(TramiteInstancia tramite) {
        tramite.setFechaCreacion(LocalDateTime.now());
        tramite.setFechaActualizacion(LocalDateTime.now());
        if (tramite.getEstado() == null) {
            tramite.setEstado("PENDIENTE");
        }

        TramiteInstancia guardado = tramiteRepository.save(tramite);

        // Emitir evento en tiempo real
        messagingTemplate.convertAndSend("/topic/tramites", guardado);
        messagingTemplate.convertAndSend("/topic/tramites/nuevo", guardado);

        return guardado;
    }

    /**
     * Actualiza un trámite existente y emite evento WebSocket.
     */
    public Optional<TramiteInstancia> actualizar(String id, TramiteInstancia tramiteActualizado) {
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

            TramiteInstancia guardado = tramiteRepository.save(tramiteExistente);

            // Emitir evento en tiempo real
            messagingTemplate.convertAndSend("/topic/tramites", guardado);
            messagingTemplate.convertAndSend("/topic/tramites/estado", guardado);

            return guardado;
        });
    }

    /**
     * Cambia únicamente el estado de un trámite y emite evento WebSocket.
     * Si el trámite tiene una política asociada, avanza automáticamente al siguiente paso.
     */
    public Optional<TramiteInstancia> cambiarEstado(String id, String nuevoEstado) {
        return tramiteRepository.findById(id).map(tramite -> {
            String estadoAnterior = tramite.getEstado();
            tramite.setEstado(nuevoEstado);
            tramite.setFechaActualizacion(LocalDateTime.now());

            if (tramite.getPoliticaId() != null) {
                Optional<NodoActividad> siguientePasoOpt = flujoService.obtenerSiguientePaso(
                        tramite, tramite.getDatosFormulario()
                );

                if (siguientePasoOpt.isPresent()) {
                    NodoActividad siguientePaso = siguientePasoOpt.get();

                    HistorialPaso historialAnterior = new HistorialPaso(
                            String.valueOf(tramite.getPasoActual()),
                            tramite.getPasoActualNombre(),
                            tramite.getPasoActualDepartamento(),
                            tramite.getPasoActual()
                    );

                    if ("RECHAZADO".equals(nuevoEstado)) {
                        historialAnterior.marcarRechazado(tramite.getObservaciones());
                    } else {
                        historialAnterior.marcarCompletado();
                    }
                    tramite.agregarHistorial(historialAnterior);

                    if (flujoService.esUltimoPaso(
                            flujoService.obtenerPolitica(tramite.getPoliticaId()).orElse(null),
                            siguientePaso.getOrden())) {
                        tramite.setEstado("FINALIZADO");
                    }

                    tramite.setPasoActual(siguientePaso.getOrden());
                    tramite.setPasoActualNombre(siguientePaso.getNombre());
                    tramite.setPasoActualDepartamento(siguientePaso.getDepartamento());
                }
            }

            TramiteInstancia guardado = tramiteRepository.save(tramite);

            // Emite evento al actualizar el estado general
            messagingTemplate.convertAndSend("/topic/tramites/estado", guardado);
            messagingTemplate.convertAndSend("/topic/tramites", guardado);
            
            // Requerimiento de la rúbrica: Emitir evento NUEVO_TRAMITE si fue derivado a un nuevo paso/departamento
            if (tramite.getPoliticaId() != null && "PENDIENTE".equals(nuevoEstado)) {
                java.util.Map<String, Object> eventoDerivacion = java.util.Map.of(
                    "evento", "NUEVO_TRAMITE",
                    "mensaje", "El trámite fue derivado al departamento: " + tramite.getPasoActualDepartamento(),
                    "tramite", guardado
                );
                messagingTemplate.convertAndSend("/topic/tramites/derivacion", eventoDerivacion);
            }

            return guardado;
        });
    }

    /**
     * Inicia un trámite con una política de negocio específica.
     */
    public Optional<TramiteInstancia> iniciarConPolitica(String id, String politicaId) {
        Optional<PoliticaNegocio> politicaOpt = flujoService.obtenerPolitica(politicaId);
        if (politicaOpt.isEmpty()) {
            return Optional.empty();
        }

        PoliticaNegocio politica = politicaOpt.get();
        NodoActividad primerPaso = flujoService.obtenerPrimerPaso(politica);

        return tramiteRepository.findById(id).map(tramite -> {
            tramite.setPoliticaId(politicaId);
            tramite.setPoliticaNombre(politica.getNombre());
            tramite.setPasoActual(1);
            tramite.setPasoActualNombre(primerPaso.getNombre());
            tramite.setPasoActualDepartamento(primerPaso.getDepartamento());
            tramite.setEstado("PENDIENTE");
            tramite.setFechaActualizacion(LocalDateTime.now());

            HistorialPaso historial = new HistorialPaso(
                    "1",
                    primerPaso.getNombre(),
                    primerPaso.getDepartamento(),
                    1
            );
            tramite.agregarHistorial(historial);

            return tramiteRepository.save(tramite);
        });
    }

    /**
     * Obtiene todas las políticas de negocio disponibles.
     */
    public List<PoliticaNegocio> obtenerPoliticas() {
        return flujoService.obtenerTodasLasPoliticas();
    }

    /**
     * Obtiene las políticas activas.
     */
    public List<PoliticaNegocio> obtenerPoliticasActivas() {
        return flujoService.obtenerPoliticasActivas();
    }

    /**
     * Valida que una política no tenga trámites activos antes de ser modificada o eliminada.
     */
    private void validarPoliticaSinTramitesActivos(String politicaId) {
        if (politicaId != null) {
            boolean tieneActivos = tramiteRepository.existsByPoliticaIdAndEstadoNotIn(
                    politicaId, List.of("FINALIZADO", "RECHAZADO"));
            if (tieneActivos) {
                throw new IllegalStateException("No se puede editar o dar de baja la política porque tiene trámites pendientes en ejecución.");
            }
        }
    }

    /**
     * Guarda una política de negocio.
     */
    public PoliticaNegocio guardarPolitica(PoliticaNegocio politica) {
        if (politica.getId() != null) {
            validarPoliticaSinTramitesActivos(politica.getId());
        }
        return flujoService.guardarPolitica(politica);
    }

    /**
     * Elimina una política de negocio.
     */
    public void eliminarPolitica(String id) {
        validarPoliticaSinTramitesActivos(id);
        flujoService.eliminarPolitica(id);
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
