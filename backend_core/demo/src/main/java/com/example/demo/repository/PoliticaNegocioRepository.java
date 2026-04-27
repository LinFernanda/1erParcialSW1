package com.example.demo.repository;

import com.example.demo.model.PoliticaNegocio;
import com.example.demo.model.TipoFlujo;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PoliticaNegocioRepository extends MongoRepository<PoliticaNegocio, String> {

    Optional<PoliticaNegocio> findByNombre(String nombre);

    List<PoliticaNegocio> findByActivaTrue();

    List<PoliticaNegocio> findByCategoria(String categoria);

    List<PoliticaNegocio> findByTipoFlujo(TipoFlujo tipoFlujo);

    List<PoliticaNegocio> findByActivaTrueAndCategoria(String categoria);
}
