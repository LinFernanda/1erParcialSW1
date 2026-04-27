package com.example.demo.service;

import com.example.demo.model.Departamento;
import com.example.demo.repository.DepartamentoRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DepartamentoService {

    private final DepartamentoRepository departamentoRepository;

    public DepartamentoService(DepartamentoRepository departamentoRepository) {
        this.departamentoRepository = departamentoRepository;
    }

    public List<Departamento> getAll() {
        return departamentoRepository.findAll();
    }

    public Optional<Departamento> getById(String id) {
        return departamentoRepository.findById(id);
    }

    public Departamento create(Departamento departamento) {
        return departamentoRepository.save(departamento);
    }

    public Departamento update(String id, Departamento departamento) {
        return departamentoRepository.findById(id)
                .map(existing -> {
                    existing.setNombre(departamento.getNombre());
                    existing.setDescripcion(departamento.getDescripcion());
                    existing.setRolesPermitidos(departamento.getRolesPermitidos());
                    return departamentoRepository.save(existing);
                })
                .orElseThrow(() -> new RuntimeException("Departamento no encontrado"));
    }

    public void delete(String id) {
        departamentoRepository.deleteById(id);
    }
}
