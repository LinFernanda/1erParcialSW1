package com.example.demo.repository;

import com.example.demo.model.Funcionario;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface FuncionarioRepository extends MongoRepository<Funcionario, String> {
    Funcionario findByEmail(String email);
    List<Funcionario> findByDepartamentoId(String departamentoId);
}
