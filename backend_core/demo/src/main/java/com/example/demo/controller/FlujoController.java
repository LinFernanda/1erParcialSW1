package com.example.demo.controller;

import com.example.demo.model.HistorialPaso;
import com.example.demo.model.TramiteInstancia;
import com.example.demo.service.TramiteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

/**
 * Controlador REST para la gestión del flujo de trámites.
 * Permite a los funcionarios avanzar trámites entre pasos.
 */
@RestController
@RequestMapping("/api/flujo")
@CrossOrigin(origins = "*")
public class FlujoController {

    private final TramiteService tramiteService;

    public FlujoController(TramiteService tramiteService) {
        this.tramiteService = tramiteService;
    }

    @PostMapping("/{tramiteId}/completar")
    public ResponseEntity<TramiteInstancia> completarPaso(
            @PathVariable String tramiteId,
            @RequestBody(required = false) Map<String, Object> datosFormulario) {

        Optional<TramiteInstancia> tramiteOpt = tramiteService.obtenerPorId(tramiteId);
        if (tramiteOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TramiteInstancia tramite = tramiteOpt.get();

        if (datosFormulario != null && !datosFormulario.isEmpty()) {
            tramite.setDatosFormulario(datosFormulario);
        }

        Optional<TramiteInstancia> actualizado = tramiteService.cambiarEstado(tramiteId, "COMPLETADO");
        return actualizado.map(ResponseEntity::ok)
                .orElse(ResponseEntity.badRequest().build());
    }

    @PostMapping("/{tramiteId}/rechazar")
    public ResponseEntity<TramiteInstancia> rechazarPaso(
            @PathVariable String tramiteId,
            @RequestBody Map<String, String> body) {

        String motivo = body.get("motivo");

        Optional<TramiteInstancia> tramiteOpt = tramiteService.obtenerPorId(tramiteId);
        if (tramiteOpt.isPresent()) {
            TramiteInstancia tramite = tramiteOpt.get();
            tramite.setObservaciones(motivo);
            tramiteService.actualizar(tramiteId, tramite);
        }

        Optional<TramiteInstancia> actualizado = tramiteService.cambiarEstado(tramiteId, "RECHAZADO");
        return actualizado.map(ResponseEntity::ok)
                .orElse(ResponseEntity.badRequest().build());
    }

    @GetMapping("/{tramiteId}/historial")
    public ResponseEntity<?> obtenerHistorial(@PathVariable String tramiteId) {
        return tramiteService.obtenerPorId(tramiteId)
                .map(t -> ResponseEntity.ok(t.getHistorialPasos()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{tramiteId}/paso-actual")
    public ResponseEntity<?> obtenerPasoActual(@PathVariable String tramiteId) {
        return tramiteService.obtenerPorId(tramiteId)
                .map(t -> ResponseEntity.ok(Map.of(
                        "pasoActual", t.getPasoActual(),
                        "pasoNombre", t.getPasoActualNombre(),
                        "departamento", t.getPasoActualDepartamento(),
                        "politicaId", t.getPoliticaId() != null ? t.getPoliticaId() : "",
                        "politicaNombre", t.getPoliticaNombre() != null ? t.getPoliticaNombre() : "")))
                .orElse(ResponseEntity.notFound().build());
    }
}