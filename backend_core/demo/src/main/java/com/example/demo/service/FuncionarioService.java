package com.example.demo.service;

import com.example.demo.model.Funcionario;
import com.example.demo.repository.FuncionarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class FuncionarioService {

    private final FuncionarioRepository funcionarioRepository;
    private final PasswordEncoder passwordEncoder;

    public FuncionarioService(FuncionarioRepository funcionarioRepository, PasswordEncoder passwordEncoder) {
        this.funcionarioRepository = funcionarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<Funcionario> getAll() {
        return funcionarioRepository.findAll();
    }

    public Optional<Funcionario> getById(String id) {
        return funcionarioRepository.findById(id);
    }

    public Funcionario create(Funcionario funcionario) {
        // Encriptar password
        funcionario.setPassword(passwordEncoder.encode(funcionario.getPassword()));
        return funcionarioRepository.save(funcionario);
    }

    public Funcionario update(String id, Funcionario funcionario) {
        return funcionarioRepository.findById(id)
                .map(existing -> {
                    existing.setNombreCompleto(funcionario.getNombreCompleto());
                    existing.setEmail(funcionario.getEmail());
                    existing.setDepartamentoId(funcionario.getDepartamentoId());
                    existing.setRol(funcionario.getRol());
                    if (funcionario.getPassword() != null && !funcionario.getPassword().isEmpty()) {
                        existing.setPassword(passwordEncoder.encode(funcionario.getPassword()));
                    }
                    return funcionarioRepository.save(existing);
                })
                .orElseThrow(() -> new RuntimeException("Funcionario no encontrado"));
    }

    public void delete(String id) {
        funcionarioRepository.deleteById(id);
    }
}
