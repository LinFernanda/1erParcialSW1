package com.example.demo.controller;

import com.example.demo.model.Tramite;
import com.example.demo.service.TramiteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controlador REST para la gestión de trámites.
 * Expone endpoints CRUD que el frontend consume.
 */
@RestController
@RequestMapping("/api/tramites")
@CrossOrigin(origins = "*")
public class TramiteController {

    private final TramiteService tramiteService;

    public TramiteController(TramiteService tramiteService) {
        this.tramiteService = tramiteService;
    }

    /**
     * GET /api/tramites
     * Obtiene todos los trámites. Opcionalmente filtra por estado o solicitante.
     */
    @GetMapping
    public ResponseEntity<List<Tramite>> obtenerTodos(
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String solicitante) {

        List<Tramite> tramites;

        if (estado != null && !estado.isEmpty()) {
            tramites = tramiteService.obtenerPorEstado(estado);
        } else if (solicitante != null && !solicitante.isEmpty()) {
            tramites = tramiteService.obtenerPorSolicitante(solicitante);
        } else {
            tramites = tramiteService.obtenerTodos();
        }

        return ResponseEntity.ok(tramites);
    }

    /**
     * GET /api/tramites/{id}
     * Obtiene un trámite específico por su ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<Tramite> obtenerPorId(@PathVariable String id) {
        return tramiteService.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * POST /api/tramites
     * Crea un nuevo trámite.
     */
    @PostMapping
    public ResponseEntity<Tramite> crear(@RequestBody Tramite tramite) {
        Tramite creado = tramiteService.crear(tramite);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    /**
     * PUT /api/tramites/{id}
     * Actualiza un trámite existente.
     */
    @PutMapping("/{id}")
    public ResponseEntity<Tramite> actualizar(@PathVariable String id,
                                               @RequestBody Tramite tramite) {
        return tramiteService.actualizar(id, tramite)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * PATCH /api/tramites/{id}/estado
     * Cambia únicamente el estado de un trámite (endpoint optimizado para el flujo de estados).
     */
    @PatchMapping("/{id}/estado")
    public ResponseEntity<Tramite> cambiarEstado(@PathVariable String id,
                                                  @RequestBody Map<String, String> body) {
        String nuevoEstado = body.get("estado");
        if (nuevoEstado == null || nuevoEstado.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        return tramiteService.cambiarEstado(id, nuevoEstado)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * DELETE /api/tramites/{id}
     * Elimina un trámite por su ID.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        if (tramiteService.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
