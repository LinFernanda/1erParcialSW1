package com.example.demo.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Modelo que representa un trámite en el sistema.
 * Se almacena en la colección "tramites" de MongoDB.
 */
@Document(collection = "tramites")
public class TramiteInstancia {

    @Id
    private String id;

    private String titulo;
    private String descripcion;
    private String solicitante;
    private String estado;
    private String categoria;
    private String prioridad;
    private String observaciones;
    private LocalDateTime fechaCreacion;
    private LocalDateTime fechaActualizacion;

    private String politicaId;
    private String politicaNombre;
    private int pasoActual;
    private String pasoActualNombre;
    private String pasoActualDepartamento;
    private Map<String, Object> datosFormulario;
    private List<HistorialPaso> historialPasos;

    public TramiteInstancia() {
        this.fechaCreacion = LocalDateTime.now();
        this.fechaActualizacion = LocalDateTime.now();
        this.estado = "PENDIENTE";
        this.pasoActual = 1;
        this.historialPasos = new ArrayList<>();
    }

    // ========================
    // Getters y Setters
    // ========================

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getSolicitante() {
        return solicitante;
    }

    public void setSolicitante(String solicitante) {
        this.solicitante = solicitante;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getCategoria() {
        return categoria;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public String getPrioridad() {
        return prioridad;
    }

    public void setPrioridad(String prioridad) {
        this.prioridad = prioridad;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }

    public void setFechaCreacion(LocalDateTime fechaCreacion) {
        this.fechaCreacion = fechaCreacion;
    }

    public LocalDateTime getFechaActualizacion() {
        return fechaActualizacion;
    }

    public void setFechaActualizacion(LocalDateTime fechaActualizacion) {
        this.fechaActualizacion = fechaActualizacion;
    }

    public String getPoliticaId() { return politicaId; }
    public void setPoliticaId(String politicaId) { this.politicaId = politicaId; }
    public String getPoliticaNombre() { return politicaNombre; }
    public void setPoliticaNombre(String politicaNombre) { this.politicaNombre = politicaNombre; }
    public int getPasoActual() { return pasoActual; }
    public void setPasoActual(int pasoActual) { this.pasoActual = pasoActual; }
    public String getPasoActualNombre() { return pasoActualNombre; }
    public void setPasoActualNombre(String pasoActualNombre) { this.pasoActualNombre = pasoActualNombre; }
    public String getPasoActualDepartamento() { return pasoActualDepartamento; }
    public void setPasoActualDepartamento(String pasoActualDepartamento) { this.pasoActualDepartamento = pasoActualDepartamento; }
    public Map<String, Object> getDatosFormulario() { return datosFormulario; }
    public void setDatosFormulario(Map<String, Object> datosFormulario) { this.datosFormulario = datosFormulario; }
    public List<HistorialPaso> getHistorialPasos() { return historialPasos; }
    public void setHistorialPasos(List<HistorialPaso> historialPasos) { this.historialPasos = historialPasos; }

    public void agregarHistorial(HistorialPaso historial) {
        if (this.historialPasos == null) {
            this.historialPasos = new ArrayList<>();
        }
        this.historialPasos.add(historial);
    }
}
