package com.example.demo.controller;

import com.example.demo.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Controlador REST para el Motor Analítico y de Rendimiento.
 * Todos los endpoints están protegidos y requieren rol ADMINISTRADOR.
 */
@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    /**
     * Obtiene el resumen ejecutivo con KPIs generales del sistema.
     * GET /api/analytics/resumen
     */
    @GetMapping("/resumen")
    public ResponseEntity<Map<String, Object>> obtenerResumen() {
        return ResponseEntity.ok(analyticsService.obtenerResumenEjecutivo());
    }

    /**
     * Identifica cuellos de botella: departamentos que retienen trámites por más tiempo.
     * Ordenados de mayor a menor tiempo promedio de retención.
     * GET /api/analytics/cuellos-de-botella
     */
    @GetMapping("/cuellos-de-botella")
    public ResponseEntity<List<Map<String, Object>>> obtenerCuellosDeBotella() {
        return ResponseEntity.ok(analyticsService.calcularCuellosDeBotella());
    }

    /**
     * Mide la carga de trabajo actual por área/departamento.
     * Incluye: pendientes, en proceso, finalizados, nivel de saturación.
     * GET /api/analytics/carga-por-area
     */
    @GetMapping("/carga-por-area")
    public ResponseEntity<List<Map<String, Object>>> obtenerCargaPorArea() {
        return ResponseEntity.ok(analyticsService.calcularCargaPorArea());
    }

    /**
     * Identifica funcionarios con bajo rendimiento (tiempos de atención excesivos).
     * Incluye: evaluación, tasa de rechazo, alerta de bajo rendimiento.
     * GET /api/analytics/rendimiento-funcionarios
     */
    @GetMapping("/rendimiento-funcionarios")
    public ResponseEntity<List<Map<String, Object>>> obtenerRendimientoFuncionarios() {
        return ResponseEntity.ok(analyticsService.calcularRendimientoFuncionarios());
    }

    /**
     * Obtiene todos los reportes en una sola llamada (para dashboards).
     * GET /api/analytics/completo
     */
    @GetMapping("/completo")
    public ResponseEntity<Map<String, Object>> obtenerReporteCompleto() {
        Map<String, Object> reporte = new java.util.LinkedHashMap<>();
        reporte.put("resumen", analyticsService.obtenerResumenEjecutivo());
        reporte.put("cuellosDeBotella", analyticsService.calcularCuellosDeBotella());
        reporte.put("cargaPorArea", analyticsService.calcularCargaPorArea());
        reporte.put("rendimientoFuncionarios", analyticsService.calcularRendimientoFuncionarios());
        return ResponseEntity.ok(reporte);
    }
}
