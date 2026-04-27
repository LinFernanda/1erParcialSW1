package com.example.demo.controller;

import com.example.demo.model.PoliticaNegocio;
import com.example.demo.service.TramiteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controlador REST para la gestión de políticas de negocio (workflows).
 */
@RestController
@RequestMapping("/api/politicas")
@CrossOrigin(origins = "*")
public class PoliticaController {

    private final TramiteService tramiteService;

    public PoliticaController(TramiteService tramiteService) {
        this.tramiteService = tramiteService;
    }

    @GetMapping
    public ResponseEntity<List<PoliticaNegocio>> obtenerTodas() {
        return ResponseEntity.ok(tramiteService.obtenerPoliticas());
    }

    @GetMapping("/activas")
    public ResponseEntity<List<PoliticaNegocio>> obtenerActivas() {
        return ResponseEntity.ok(tramiteService.obtenerPoliticasActivas());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PoliticaNegocio> obtenerPorId(@PathVariable String id) {
        return tramiteService.obtenerPoliticas().stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<PoliticaNegocio> crear(@RequestBody PoliticaNegocio politica) {
        PoliticaNegocio creada = tramiteService.guardarPolitica(politica);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PoliticaNegocio> actualizar(@PathVariable String id,
                                                      @RequestBody PoliticaNegocio politica) {
        if (politica.getId() == null) {
            politica.setId(id);
        }
        PoliticaNegocio actualizada = tramiteService.guardarPolitica(politica);
        return ResponseEntity.ok(actualizada);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        tramiteService.eliminarPolitica(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/asignar/{tramiteId}")
    public ResponseEntity<String> asignarPolitica(@PathVariable String id,
                                                   @PathVariable String tramiteId) {
        return tramiteService.iniciarConPolitica(tramiteId, id)
                .map(t -> ResponseEntity.ok("Política asignada correctamente"))
                .orElse(ResponseEntity.notFound().build());
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<java.util.Map<String, String>> handleIllegalState(IllegalStateException e) {
        return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
    }
}
