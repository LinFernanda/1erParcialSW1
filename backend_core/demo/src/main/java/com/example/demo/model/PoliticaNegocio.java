package com.example.demo.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "politicas_negocio")
public class PoliticaNegocio {

    @Id
    private String id;

    private String nombre;
    private String descripcion;
    private String categoria;
    private TipoFlujo tipoFlujo;
    private List<NodoActividad> pasos;
    private boolean activa;
    private LocalDateTime fechaCreacion;
    private LocalDateTime fechaActualizacion;
    private String workflowJson;

    public PoliticaNegocio() {
        this.pasos = new ArrayList<>();
        this.activa = true;
        this.fechaCreacion = LocalDateTime.now();
        this.fechaActualizacion = LocalDateTime.now();
        this.tipoFlujo = TipoFlujo.LINEAL;
    }

    public PoliticaNegocio(String nombre, String descripcion, TipoFlujo tipoFlujo) {
        this();
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.tipoFlujo = tipoFlujo;
    }

    public void agregarPaso(NodoActividad paso) {
        if (this.pasos == null) {
            this.pasos = new ArrayList<>();
        }
        paso.setOrden(this.pasos.size() + 1);
        this.pasos.add(paso);
    }

    public NodoActividad getPasoPorOrden(int orden) {
        return this.pasos.stream()
                .filter(p -> p.getOrden() == orden)
                .findFirst()
                .orElse(null);
    }

    public NodoActividad getPrimerPaso() {
        return this.pasos.stream()
                .filter(p -> p.esPrimerPaso())
                .findFirst()
                .orElse(null);
    }

    public NodoActividad getUltimoPaso() {
        return this.pasos.stream()
                .reduce((first, second) -> second)
                .orElse(null);
    }

    public int getTotalPasos() {
        return this.pasos != null ? this.pasos.size() : 0;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }
    public TipoFlujo getTipoFlujo() { return tipoFlujo; }
    public void setTipoFlujo(TipoFlujo tipoFlujo) { this.tipoFlujo = tipoFlujo; }
    public List<NodoActividad> getPasos() { return pasos; }
    public void setPasos(List<NodoActividad> pasos) { this.pasos = pasos; }
    public boolean isActiva() { return activa; }
    public void setActiva(boolean activa) { this.activa = activa; }
    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
    public LocalDateTime getFechaActualizacion() { return fechaActualizacion; }
    public void setFechaActualizacion(LocalDateTime fechaActualizacion) { this.fechaActualizacion = fechaActualizacion; }
    public String getWorkflowJson() { return workflowJson; }
    public void setWorkflowJson(String workflowJson) { this.workflowJson = workflowJson; }
}