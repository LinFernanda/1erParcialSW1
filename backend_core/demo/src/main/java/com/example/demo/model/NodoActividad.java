package com.example.demo.model;

import java.util.List;
import java.util.Map;

public class NodoActividad {

    private String id;
    private String nombre;
    private String departamento;
    private TipoPaso tipo;
    private int orden;
    private Map<String, Object> formulario;
    private List<String> siguientePaso;
    private Condicion condicion;

    public NodoActividad() {}

    public NodoActividad(String nombre, String departamento, TipoPaso tipo, int orden) {
        this.nombre = nombre;
        this.departamento = departamento;
        this.tipo = tipo;
        this.orden = orden;
    }

    public boolean esUltimoPaso(int totalPasos) {
        return this.orden >= totalPasos;
    }

    public boolean esPrimerPaso() {
        return this.orden == 1;
    }

    public boolean esDecision() {
        return this.tipo == TipoPaso.DECISION;
    }

    public boolean esFork() {
        return this.tipo == TipoPaso.FORK;
    }

    public boolean esJoin() {
        return this.tipo == TipoPaso.JOIN;
    }

    public boolean esInicio() {
        return this.tipo == TipoPaso.START;
    }

    public boolean esFin() {
        return this.tipo == TipoPaso.END;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getDepartamento() { return departamento; }
    public void setDepartamento(String departamento) { this.departamento = departamento; }
    public TipoPaso getTipo() { return tipo; }
    public void setTipo(TipoPaso tipo) { this.tipo = tipo; }
    public int getOrden() { return orden; }
    public void setOrden(int orden) { this.orden = orden; }
    public Map<String, Object> getFormulario() { return formulario; }
    public void setFormulario(Map<String, Object> formulario) { this.formulario = formulario; }
    public List<String> getSiguientePaso() { return siguientePaso; }
    public void setSiguientePaso(List<String> siguientePaso) { this.siguientePaso = siguientePaso; }
    public Condicion getCondicion() { return condicion; }
    public void setCondicion(Condicion condicion) { this.condicion = condicion; }
}
