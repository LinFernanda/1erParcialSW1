package com.example.demo.model;

import java.time.LocalDateTime;
import java.util.Map;

public class HistorialPaso {

    private String pasoId;
    private String pasoNombre;
    private String departamento;
    private int orden;
    private LocalDateTime fechaEntrada;
    private LocalDateTime fechaSalida;
    private String estado;
    private String observacion;
    private String usuarioId;
    private String usuarioNombre;
    private Map<String, Object> datosFormulario;
    private boolean rechazado;
    private String motivoRechazo;

    public HistorialPaso() {
        this.fechaEntrada = LocalDateTime.now();
        this.estado = "EN_PROCESO";
    }

    public HistorialPaso(String pasoId, String pasoNombre, String departamento, int orden) {
        this();
        this.pasoId = pasoId;
        this.pasoNombre = pasoNombre;
        this.departamento = departamento;
        this.orden = orden;
    }

    public long getDuracionDias() {
        if (fechaSalida == null) {
            return java.time.temporal.ChronoUnit.DAYS.between(fechaEntrada, LocalDateTime.now());
        }
        return java.time.temporal.ChronoUnit.DAYS.between(fechaEntrada, fechaSalida);
    }

    public void marcarCompletado() {
        this.fechaSalida = LocalDateTime.now();
        this.estado = "COMPLETADO";
        this.rechazado = false;
    }

    public void marcarRechazado(String motivo) {
        this.fechaSalida = LocalDateTime.now();
        this.estado = "RECHAZADO";
        this.rechazado = true;
        this.motivoRechazo = motivo;
    }

    public String getPasoId() { return pasoId; }
    public void setPasoId(String pasoId) { this.pasoId = pasoId; }
    public String getPasoNombre() { return pasoNombre; }
    public void setPasoNombre(String pasoNombre) { this.pasoNombre = pasoNombre; }
    public String getDepartamento() { return departamento; }
    public void setDepartamento(String departamento) { this.departamento = departamento; }
    public int getOrden() { return orden; }
    public void setOrden(int orden) { this.orden = orden; }
    public LocalDateTime getFechaEntrada() { return fechaEntrada; }
    public void setFechaEntrada(LocalDateTime fechaEntrada) { this.fechaEntrada = fechaEntrada; }
    public LocalDateTime getFechaSalida() { return fechaSalida; }
    public void setFechaSalida(LocalDateTime fechaSalida) { this.fechaSalida = fechaSalida; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getObservacion() { return observacion; }
    public void setObservacion(String observacion) { this.observacion = observacion; }
    public String getUsuarioId() { return usuarioId; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }
    public String getUsuarioNombre() { return usuarioNombre; }
    public void setUsuarioNombre(String usuarioNombre) { this.usuarioNombre = usuarioNombre; }
    public Map<String, Object> getDatosFormulario() { return datosFormulario; }
    public void setDatosFormulario(Map<String, Object> datosFormulario) { this.datosFormulario = datosFormulario; }
    public boolean isRechazado() { return rechazado; }
    public void setRechazado(boolean rechazado) { this.rechazado = rechazado; }
    public String getMotivoRechazo() { return motivoRechazo; }
    public void setMotivoRechazo(String motivoRechazo) { this.motivoRechazo = motivoRechazo; }
}
