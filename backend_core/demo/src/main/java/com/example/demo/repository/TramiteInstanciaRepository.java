package com.example.demo.repository;

import com.example.demo.model.TramiteInstancia;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositorio para operaciones CRUD sobre la colección de trámites en MongoDB.
 */
@Repository
public interface TramiteInstanciaRepository extends MongoRepository<TramiteInstancia, String> {

    List<TramiteInstancia> findByEstado(String estado);

    List<TramiteInstancia> findBySolicitante(String solicitante);

    List<TramiteInstancia> findByCategoria(String categoria);

    List<TramiteInstancia> findByPrioridad(String prioridad);

    boolean existsByPoliticaIdAndEstadoNotIn(String politicaId, List<String> estados);
}
