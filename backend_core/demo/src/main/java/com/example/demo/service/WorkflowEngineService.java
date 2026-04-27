package com.example.demo.service;

import com.example.demo.model.*;
import com.example.demo.repository.PoliticaNegocioRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class WorkflowEngineService {

    private final PoliticaNegocioRepository politicaRepository;

    public WorkflowEngineService(PoliticaNegocioRepository politicaRepository) {
        this.politicaRepository = politicaRepository;
    }

    public Optional<NodoActividad> obtenerSiguientePaso(TramiteInstancia tramite, Map<String, Object> datosFormulario) {
        if (tramite.getPoliticaId() == null) {
            return Optional.empty();
        }

        Optional<PoliticaNegocio> politicaOpt = politicaRepository.findById(tramite.getPoliticaId());
        if (politicaOpt.isEmpty()) {
            return Optional.empty();
        }

        PoliticaNegocio politica = politicaOpt.get();
        int pasoActual = tramite.getPasoActual();

        return switch (politica.getTipoFlujo()) {
            case LINEAL -> obtenerSiguientePasoLineal(politica, pasoActual);
            case ALTERNATIVO -> obtenerSiguientePasoAlternativo(politica, pasoActual, datosFormulario);
            case REPETITIVO -> obtenerSiguientePasoIterativo(politica, pasoActual, tramite.getHistorialPasos());
            case PARALELO -> obtenerSiguientePasosParalelo(politica, pasoActual);
        };
    }

    private Optional<NodoActividad> obtenerSiguientePasoLineal(PoliticaNegocio politica, int pasoActual) {
        int siguienteOrden = pasoActual + 1;

        if (siguienteOrden > politica.getTotalPasos()) {
            return Optional.empty();
        }

        return Optional.ofNullable(politica.getPasoPorOrden(siguienteOrden));
    }

    private Optional<NodoActividad> obtenerSiguientePasoAlternativo(PoliticaNegocio politica, int pasoActual, Map<String, Object> datos) {
        NodoActividad pasoActualObj = politica.getPasoPorOrden(pasoActual);
        if (pasoActualObj == null || !pasoActualObj.esDecision()) {
            return obtenerSiguientePasoLineal(politica, pasoActual);
        }

        Condicion condicion = pasoActualObj.getCondicion();
        if (condicion == null || datos == null) {
            return obtenerSiguientePasoLineal(politica, pasoActual);
        }

        Object valorCampo = datos.get(condicion.getCampo());
        boolean cumpleCondicion = condicion.evaluar(valorCampo);

        String siguientePasoId = cumpleCondicion
                ? condicion.getPasoSiguienteSiCumple()
                : condicion.getPasoSiguienteSiNoCumple();

        if (siguientePasoId == null) {
            return obtenerSiguientePasoLineal(politica, pasoActual);
        }

        return politica.getPasos().stream()
                .filter(p -> p.getId().equals(siguientePasoId))
                .findFirst();
    }

    private Optional<NodoActividad> obtenerSiguientePasoIterativo(PoliticaNegocio politica, int pasoActual, List<HistorialPaso> historial) {
        if (historial == null || historial.isEmpty()) {
            return politica.getPrimerPaso() != null
                    ? Optional.of(politica.getPrimerPaso())
                    : Optional.empty();
        }

        Optional<HistorialPaso> ultimoPaso = historial.stream()
                .reduce((first, second) -> second);

        if (ultimoPaso.isPresent() && ultimoPaso.get().isRechazado()) {
            NodoActividad pasoRechazado = politica.getPasoPorOrden(pasoActual);
            if (pasoRechazado != null) {
                return Optional.of(pasoRechazado);
            }
        }

        return obtenerSiguientePasoLineal(politica, pasoActual);
    }

    private Optional<NodoActividad> obtenerSiguientePasosParalelo(PoliticaNegocio politica, int pasoActual) {
        NodoActividad pasoActualObj = politica.getPasoPorOrden(pasoActual);

        if (pasoActualObj == null || !pasoActualObj.esFork()) {
            return obtenerSiguientePasoLineal(politica, pasoActual);
        }

        List<String> siguientesIds = pasoActualObj.getSiguientePaso();
        if (siguientesIds == null || siguientesIds.isEmpty()) {
            return obtenerSiguientePasoLineal(politica, pasoActual);
        }

        return siguientesIds.stream()
                .findFirst()
                .flatMap(id -> politica.getPasos().stream()
                        .filter(p -> p.getId().equals(id))
                        .findFirst());
    }

    public NodoActividad obtenerPrimerPaso(PoliticaNegocio politica) {
        return politica.getPrimerPaso();
    }

    public boolean esUltimoPaso(PoliticaNegocio politica, int pasoActual) {
        return pasoActual >= politica.getTotalPasos();
    }

    public Optional<PoliticaNegocio> obtenerPolitica(String politicaId) {
        return politicaRepository.findById(politicaId);
    }

    public List<PoliticaNegocio> obtenerTodasLasPoliticas() {
        return politicaRepository.findAll();
    }

    public List<PoliticaNegocio> obtenerPoliticasActivas() {
        return politicaRepository.findByActivaTrue();
    }

    public PoliticaNegocio guardarPolitica(PoliticaNegocio politica) {
        politica.setFechaActualizacion(java.time.LocalDateTime.now());
        return politicaRepository.save(politica);
    }

    public void eliminarPolitica(String id) {
        politicaRepository.deleteById(id);
    }
}
