package com.example.demo.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.util.List;

@Document(collection = "departamentos")
public class Departamento {
    @Id
    private String id;
    private String nombre;
    private String descripcion;
    private List<String> rolesPermitidos;

    public Departamento() {}

    public Departamento(String nombre, String descripcion, List<String> rolesPermitidos) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.rolesPermitidos = rolesPermitidos;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public List<String> getRolesPermitidos() {
        return rolesPermitidos;
    }

    public void setRolesPermitidos(List<String> rolesPermitidos) {
        this.rolesPermitidos = rolesPermitidos;
    }
}
