package com.example.demo.repository;

import com.example.demo.model.Tramite;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositorio para operaciones CRUD sobre la colección de trámites en MongoDB.
 */
@Repository
public interface TramiteRepository extends MongoRepository<Tramite, String> {

    List<Tramite> findByEstado(String estado);

    List<Tramite> findBySolicitante(String solicitante);

    List<Tramite> findByCategoria(String categoria);

    List<Tramite> findByPrioridad(String prioridad);
}
