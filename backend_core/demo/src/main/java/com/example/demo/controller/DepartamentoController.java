package com.example.demo.controller;

import com.example.demo.model.Departamento;
import com.example.demo.service.DepartamentoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/departamentos")
public class DepartamentoController {

    private final DepartamentoService departamentoService;

    public DepartamentoController(DepartamentoService departamentoService) {
        this.departamentoService = departamentoService;
    }

    @GetMapping
    public List<Departamento> getAll() {
        return departamentoService.getAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Departamento> getById(@PathVariable String id) {
        return departamentoService.getById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Departamento create(@RequestBody Departamento departamento) {
        return departamentoService.create(departamento);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Departamento> update(@PathVariable String id, @RequestBody Departamento departamento) {
        try {
            return ResponseEntity.ok(departamentoService.update(id, departamento));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        departamentoService.delete(id);
        return ResponseEntity.ok().build();
    }
}
