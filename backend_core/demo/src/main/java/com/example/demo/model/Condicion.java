package com.example.demo.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "condiciones")
public class Condicion {

    @Id
    private String id;

    private String campo;
    private String operador;
    private Object valor;
    private String pasoSiguienteSiCumple;
    private String pasoSigienteSiNoCumple;

    public Condicion() {}

    public Condicion(String campo, String operador, Object valor, String pasoSiguienteSiCumple) {
        this.campo = campo;
        this.operador = operador;
        this.valor = valor;
        this.pasoSiguienteSiCumple = pasoSiguienteSiCumple;
    }

    public boolean evaluar(Object valorCampo) {
        if (valorCampo == null) return false;

        return switch (operador) {
            case "EQUALS" -> valorCampo.toString().equals(valor.toString());
            case "NOT_EQUALS" -> !valorCampo.toString().equals(valor.toString());
            case "CONTAINS" -> valorCampo.toString().contains(valor.toString());
            case "GREATER_THAN" -> {
                try {
                    yield Double.parseDouble(valorCampo.toString()) > Double.parseDouble(valor.toString());
                } catch (NumberFormatException e) {
                    yield false;
                }
            }
            case "LESS_THAN" -> {
                try {
                    yield Double.parseDouble(valorCampo.toString()) < Double.parseDouble(valor.toString());
                } catch (NumberFormatException e) {
                    yield false;
                }
            }
            default -> false;
        };
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCampo() { return campo; }
    public void setCampo(String campo) { this.campo = campo; }
    public String getOperador() { return operador; }
    public void setOperador(String operador) { this.operador = operador; }
    public Object getValor() { return valor; }
    public void setValor(Object valor) { this.valor = valor; }
    public String getPasoSiguienteSiCumple() { return pasoSiguienteSiCumple; }
    public void setPasoSiguienteSiCumple(String pasoSiguienteSiCumple) { this.pasoSiguienteSiCumple = pasoSiguienteSiCumple; }
    public String getPasoSiguienteSiNoCumple() { return pasoSigienteSiNoCumple; }
    public void setPasoSiguienteSiNoCumple(String pasoSigienteSiNoCumple) { this.pasoSigienteSiNoCumple = pasoSigienteSiNoCumple; }
}
