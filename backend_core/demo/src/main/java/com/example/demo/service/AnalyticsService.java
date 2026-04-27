package com.example.demo.service;

import com.example.demo.model.HistorialPaso;
import com.example.demo.model.TramiteInstancia;
import com.example.demo.repository.TramiteInstanciaRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Motor Analítico y de Rendimiento.
 * Consulta MongoDB para calcular métricas operativas:
 *  1) Cuellos de botella por departamento
 *  2) Carga de trabajo por área
 *  3) Rendimiento de funcionarios
 */
@Service
public class AnalyticsService {

    private final TramiteInstanciaRepository tramiteRepository;

    public AnalyticsService(TramiteInstanciaRepository tramiteRepository) {
        this.tramiteRepository = tramiteRepository;
    }

    // ═══════════════════════════════════════════════════════
    // 1) CUELLOS DE BOTELLA POR DEPARTAMENTO
    // ═══════════════════════════════════════════════════════

    /**
     * Calcula el tiempo promedio de retención (en horas) por departamento,
     * ordenado de mayor a menor. Un departamento con alto promedio es un cuello de botella.
     */
    public List<Map<String, Object>> calcularCuellosDeBotella() {
        List<TramiteInstancia> tramites = tramiteRepository.findAll();

        // Agrupar todos los pasos del historial por departamento
        Map<String, List<Long>> duracionesPorDepto = new LinkedHashMap<>();

        for (TramiteInstancia tramite : tramites) {
            if (tramite.getHistorialPasos() == null) continue;
            for (HistorialPaso paso : tramite.getHistorialPasos()) {
                if (paso.getDepartamento() == null || paso.getFechaEntrada() == null) continue;

                LocalDateTime salida = paso.getFechaSalida() != null
                        ? paso.getFechaSalida()
                        : LocalDateTime.now(); // Si aún está activo, medir hasta ahora

                long horas = Duration.between(paso.getFechaEntrada(), salida).toHours();

                duracionesPorDepto
                        .computeIfAbsent(paso.getDepartamento(), k -> new ArrayList<>())
                        .add(horas);
            }
        }

        // Calcular promedios y construir resultado
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (Map.Entry<String, List<Long>> entry : duracionesPorDepto.entrySet()) {
            List<Long> horas = entry.getValue();
            double promedio = horas.stream().mapToLong(Long::longValue).average().orElse(0);
            long maximo = horas.stream().mapToLong(Long::longValue).max().orElse(0);
            long totalPasos = horas.size();

            // Contar cuántos están aún sin finalizar (posible embotellamiento activo)
            long pasosActivos = tramites.stream()
                    .filter(t -> entry.getKey().equals(t.getPasoActualDepartamento()))
                    .filter(t -> !"FINALIZADO".equals(t.getEstado()) && !"RECHAZADO".equals(t.getEstado()))
                    .count();

            Map<String, Object> depto = new LinkedHashMap<>();
            depto.put("departamento", entry.getKey());
            depto.put("promedioHoras", Math.round(promedio * 100.0) / 100.0);
            depto.put("maximoHoras", maximo);
            depto.put("totalPasosHistoricos", totalPasos);
            depto.put("tramitesRetenidosAhora", pasosActivos);
            depto.put("esCuelloDeBotella", promedio > 48); // > 2 días = alerta

            resultado.add(depto);
        }

        // Ordenar de mayor a menor promedio
        resultado.sort((a, b) -> Double.compare(
                (double) b.get("promedioHoras"),
                (double) a.get("promedioHoras")
        ));

        return resultado;
    }

    // ═══════════════════════════════════════════════════════
    // 2) CARGA DE TRABAJO POR ÁREA
    // ═══════════════════════════════════════════════════════

    /**
     * Mide la carga actual de cada departamento: trámites pendientes,
     * en proceso, completados, y la distribución porcentual.
     */
    public List<Map<String, Object>> calcularCargaPorArea() {
        List<TramiteInstancia> tramites = tramiteRepository.findAll();

        // Agrupar trámites activos por departamento actual
        Map<String, List<TramiteInstancia>> porDepto = tramites.stream()
                .filter(t -> t.getPasoActualDepartamento() != null)
                .collect(Collectors.groupingBy(TramiteInstancia::getPasoActualDepartamento));

        long totalGeneral = tramites.size();
        List<Map<String, Object>> resultado = new ArrayList<>();

        for (Map.Entry<String, List<TramiteInstancia>> entry : porDepto.entrySet()) {
            List<TramiteInstancia> deptTramites = entry.getValue();

            long pendientes = deptTramites.stream().filter(t -> "PENDIENTE".equals(t.getEstado())).count();
            long enProceso = deptTramites.stream().filter(t -> "EN_PROCESO".equals(t.getEstado())).count();
            long finalizados = deptTramites.stream()
                    .filter(t -> "FINALIZADO".equals(t.getEstado()) || "COMPLETADO".equals(t.getEstado()))
                    .count();
            long rechazados = deptTramites.stream().filter(t -> "RECHAZADO".equals(t.getEstado())).count();

            double porcentajeCarga = totalGeneral > 0
                    ? Math.round((double) deptTramites.size() / totalGeneral * 10000.0) / 100.0
                    : 0;

            // Calcular urgencia: trámites URGENTE o ALTA prioridad pendientes
            long urgentes = deptTramites.stream()
                    .filter(t -> !"FINALIZADO".equals(t.getEstado()) && !"RECHAZADO".equals(t.getEstado()))
                    .filter(t -> "URGENTE".equals(t.getPrioridad()) || "ALTA".equals(t.getPrioridad()))
                    .count();

            Map<String, Object> area = new LinkedHashMap<>();
            area.put("departamento", entry.getKey());
            area.put("totalTramites", deptTramites.size());
            area.put("pendientes", pendientes);
            area.put("enProceso", enProceso);
            area.put("finalizados", finalizados);
            area.put("rechazados", rechazados);
            area.put("porcentajeCarga", porcentajeCarga);
            area.put("tramitesUrgentes", urgentes);

            // Nivel de saturación
            String nivel;
            if (pendientes + enProceso > 10) nivel = "CRITICO";
            else if (pendientes + enProceso > 5) nivel = "ALTO";
            else if (pendientes + enProceso > 2) nivel = "MODERADO";
            else nivel = "NORMAL";
            area.put("nivelSaturacion", nivel);

            resultado.add(area);
        }

        resultado.sort((a, b) -> Integer.compare(
                (int) b.get("totalTramites"),
                (int) a.get("totalTramites")
        ));

        return resultado;
    }

    // ═══════════════════════════════════════════════════════
    // 3) RENDIMIENTO DE FUNCIONARIOS
    // ═══════════════════════════════════════════════════════

    /**
     * Identifica funcionarios con tiempos de atención excesivos
     * basándose en el historial de pasos donde aparece su usuarioId/usuarioNombre.
     */
    public List<Map<String, Object>> calcularRendimientoFuncionarios() {
        List<TramiteInstancia> tramites = tramiteRepository.findAll();

        // Extraer todos los pasos que tienen funcionario asignado
        Map<String, List<HistorialPaso>> pasosPorFuncionario = new LinkedHashMap<>();

        for (TramiteInstancia tramite : tramites) {
            if (tramite.getHistorialPasos() == null) continue;
            for (HistorialPaso paso : tramite.getHistorialPasos()) {
                String funcionarioKey = paso.getUsuarioNombre() != null
                        ? paso.getUsuarioNombre()
                        : paso.getUsuarioId();

                if (funcionarioKey == null || funcionarioKey.isBlank()) {
                    // Asignar al departamento si no hay usuario específico
                    funcionarioKey = paso.getDepartamento() != null
                            ? "Equipo " + paso.getDepartamento()
                            : "Sin asignar";
                }

                pasosPorFuncionario
                        .computeIfAbsent(funcionarioKey, k -> new ArrayList<>())
                        .add(paso);
            }
        }

        List<Map<String, Object>> resultado = new ArrayList<>();

        for (Map.Entry<String, List<HistorialPaso>> entry : pasosPorFuncionario.entrySet()) {
            List<HistorialPaso> pasos = entry.getValue();

            // Calcular tiempos para pasos completados
            List<Long> tiemposHoras = pasos.stream()
                    .filter(p -> p.getFechaEntrada() != null)
                    .map(p -> {
                        LocalDateTime salida = p.getFechaSalida() != null
                                ? p.getFechaSalida()
                                : LocalDateTime.now();
                        return Duration.between(p.getFechaEntrada(), salida).toHours();
                    })
                    .collect(Collectors.toList());

            double promedio = tiemposHoras.stream().mapToLong(Long::longValue).average().orElse(0);
            long maximo = tiemposHoras.stream().mapToLong(Long::longValue).max().orElse(0);
            long minimo = tiemposHoras.stream().mapToLong(Long::longValue).min().orElse(0);

            long completados = pasos.stream().filter(p -> "COMPLETADO".equals(p.getEstado())).count();
            long rechazados = pasos.stream().filter(p -> p.isRechazado()).count();
            long enProceso = pasos.stream().filter(p -> "EN_PROCESO".equals(p.getEstado())).count();

            double tasaRechazo = pasos.size() > 0
                    ? Math.round((double) rechazados / pasos.size() * 10000.0) / 100.0
                    : 0;

            // Evaluar rendimiento
            String evaluacion;
            if (promedio <= 24) evaluacion = "EXCELENTE";
            else if (promedio <= 48) evaluacion = "BUENO";
            else if (promedio <= 72) evaluacion = "REGULAR";
            else evaluacion = "BAJO_RENDIMIENTO";

            Map<String, Object> funcionario = new LinkedHashMap<>();
            funcionario.put("funcionario", entry.getKey());
            funcionario.put("totalPasosAtendidos", pasos.size());
            funcionario.put("completados", completados);
            funcionario.put("rechazados", rechazados);
            funcionario.put("enProceso", enProceso);
            funcionario.put("promedioHoras", Math.round(promedio * 100.0) / 100.0);
            funcionario.put("maximoHoras", maximo);
            funcionario.put("minimoHoras", minimo);
            funcionario.put("tasaRechazo", tasaRechazo);
            funcionario.put("evaluacion", evaluacion);
            funcionario.put("alertaBajoRendimiento", "BAJO_RENDIMIENTO".equals(evaluacion));

            resultado.add(funcionario);
        }

        // Ordenar: bajo rendimiento primero
        resultado.sort((a, b) -> Double.compare(
                (double) b.get("promedioHoras"),
                (double) a.get("promedioHoras")
        ));

        return resultado;
    }

    // ═══════════════════════════════════════════════════════
    // RESUMEN EJECUTIVO (Dashboard)
    // ═══════════════════════════════════════════════════════

    /**
     * Genera un resumen ejecutivo con KPIs generales del sistema.
     */
    public Map<String, Object> obtenerResumenEjecutivo() {
        List<TramiteInstancia> tramites = tramiteRepository.findAll();

        long total = tramites.size();
        long pendientes = tramites.stream().filter(t -> "PENDIENTE".equals(t.getEstado())).count();
        long enProceso = tramites.stream().filter(t -> "EN_PROCESO".equals(t.getEstado())).count();
        long finalizados = tramites.stream()
                .filter(t -> "FINALIZADO".equals(t.getEstado()) || "COMPLETADO".equals(t.getEstado()))
                .count();
        long rechazados = tramites.stream().filter(t -> "RECHAZADO".equals(t.getEstado())).count();

        // Tiempo promedio de resolución completa (solo finalizados)
        OptionalDouble tiempoPromedioResolucion = tramites.stream()
                .filter(t -> "FINALIZADO".equals(t.getEstado()) || "COMPLETADO".equals(t.getEstado()))
                .filter(t -> t.getFechaCreacion() != null && t.getFechaActualizacion() != null)
                .mapToLong(t -> Duration.between(t.getFechaCreacion(), t.getFechaActualizacion()).toHours())
                .average();

        // Departamento con más carga
        String deptoMasCargado = tramites.stream()
                .filter(t -> t.getPasoActualDepartamento() != null)
                .filter(t -> !"FINALIZADO".equals(t.getEstado()) && !"RECHAZADO".equals(t.getEstado()))
                .collect(Collectors.groupingBy(TramiteInstancia::getPasoActualDepartamento, Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("N/A");

        // Tasa de resolución
        double tasaResolucion = total > 0
                ? Math.round((double) finalizados / total * 10000.0) / 100.0
                : 0;

        Map<String, Object> resumen = new LinkedHashMap<>();
        resumen.put("totalTramites", total);
        resumen.put("pendientes", pendientes);
        resumen.put("enProceso", enProceso);
        resumen.put("finalizados", finalizados);
        resumen.put("rechazados", rechazados);
        resumen.put("tasaResolucion", tasaResolucion);
        resumen.put("tiempoPromedioResolucionHoras",
                tiempoPromedioResolucion.isPresent()
                        ? Math.round(tiempoPromedioResolucion.getAsDouble() * 100.0) / 100.0
                        : 0);
        resumen.put("departamentoMasCargado", deptoMasCargado);
        resumen.put("fechaConsulta", LocalDateTime.now().toString());

        return resumen;
    }
}
