package com.example.demo.config;

import com.example.demo.model.*;
import com.example.demo.repository.PoliticaNegocioRepository;
import com.example.demo.repository.DepartamentoRepository;
import com.example.demo.repository.FuncionarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initDatos(PoliticaNegocioRepository polRepo, DepartamentoRepository deptoRepo, FuncionarioRepository funcRepo, org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        return args -> {
            // Force reset of departments and officials to ensure correct roles and passwords
            deptoRepo.deleteAll();
            funcRepo.deleteAll();
            crearDepartamentosYFuncionarios(deptoRepo, funcRepo, passwordEncoder);
            System.out.println("=== DEPARTAMENTOS Y FUNCIONARIOS RESETEADOS CORRECTAMENTE ===");

            if (polRepo.count() == 0) {
                crearPoliticaLineal(polRepo);
                crearPoliticaAlternativa(polRepo);
                crearPoliticaIterativa(polRepo);
                crearPoliticaParalela(polRepo);
                System.out.println("=== POLÍTICAS DE NEGOCIO INICIALIZADAS ===");
            }
        };
    }

    private void crearDepartamentosYFuncionarios(DepartamentoRepository deptoRepo, FuncionarioRepository funcRepo, org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        Departamento dptoAtencion = new Departamento("Atención al Cliente", "Recepción de trámites", Arrays.asList("RECEPCIONISTA", "CAJERO"));
        Departamento dptoTecnico = new Departamento("Dpto. Técnico", "Evaluaciones y operaciones de campo", Arrays.asList("EVALUADOR", "INSPECTOR"));
        Departamento dptoLegal = new Departamento("Legal", "Asuntos jurídicos y contratos", Arrays.asList("ABOGADO"));
        Departamento dptoDireccion = new Departamento("Dirección", "Toma de decisiones finales", Arrays.asList("DIRECTOR"));
        
        deptoRepo.saveAll(Arrays.asList(dptoAtencion, dptoTecnico, dptoLegal, dptoDireccion));

        String encodedPassword = passwordEncoder.encode("123456");

        Funcionario f1 = new Funcionario("Ana López", "func1@cre.com.bo", dptoAtencion.getId(), "OPERATIVO", encodedPassword);
        Funcionario f2 = new Funcionario("Carlos Méndez", "func2@cre.com.bo", dptoTecnico.getId(), "OPERATIVO", encodedPassword);
        Funcionario f3 = new Funcionario("Dra. Elena Ruiz", "legal@cre.com.bo", dptoLegal.getId(), "OPERATIVO", encodedPassword);
        Funcionario admin = new Funcionario("Admin Principal", "admin@cre.com.bo", dptoDireccion.getId(), "ADMINISTRADOR", encodedPassword);

        funcRepo.saveAll(Arrays.asList(f1, f2, f3, admin));
    }

    private void crearPoliticaLineal(PoliticaNegocioRepository repository) {
        PoliticaNegocio politica = new PoliticaNegocio();
        politica.setNombre("Solicitud Medidor CRE - Lineal");
        politica.setDescripcion("Flujo lineal para solicitud de medidor de luz");
        politica.setCategoria("SERVICIOS");
        politica.setTipoFlujo(TipoFlujo.LINEAL);

        List<NodoActividad> pasos = Arrays.asList(
                crearPaso("AtencionCliente", "ATENCION", TipoPaso.NORMAL, 1),
                crearPaso("EvaluacionTecnica", "TECNICO", TipoPaso.NORMAL, 2),
                crearPaso("RevisionLegal", "LEGAL", TipoPaso.NORMAL, 3),
                crearPaso("Instalacion", "OPERACIONES", TipoPaso.END, 4)
        );

        politica.setPasos(pasos);
        repository.save(politica);
    }

    private void crearPoliticaAlternativa(PoliticaNegocioRepository repository) {
        PoliticaNegocio politica = new PoliticaNegocio();
        politica.setNombre("Solicitud Terreno CRE - Alternativo");
        politica.setDescripcion("Flujo alternativo basado en verificación de terreno");
        politica.setCategoria("SERVICIOS");
        politica.setTipoFlujo(TipoFlujo.ALTERNATIVO);

        Condicion condicion = new Condicion();
        condicion.setCampo("terrenoEnRegla");
        condicion.setOperador("EQUALS");
        condicion.setValor("true");
        condicion.setPasoSiguienteSiCumple("paso3");
        condicion.setPasoSiguienteSiNoCumple("paso2");

        NodoActividad paso1 = crearPaso("AtencionCliente", "ATENCION", TipoPaso.NORMAL, 1);
        NodoActividad paso2 = crearPaso("Subsanacion", "ATENCION", TipoPaso.NORMAL, 2);
        paso2.setId("paso2");

        NodoActividad paso3 = crearPaso("Aprobacion", "DIRECCION", TipoPaso.NORMAL, 3);
        paso3.setId("paso3");
        paso3.setCondicion(condicion);

        NodoActividad paso4 = crearPaso("Finalizacion", "ATENCION", TipoPaso.END, 4);

        politica.setPasos(Arrays.asList(paso1, paso2, paso3, paso4));
        repository.save(politica);
    }

    private void crearPoliticaIterativa(PoliticaNegocioRepository repository) {
        PoliticaNegocio politica = new PoliticaNegocio();
        politica.setNombre("Solicitud Permiso Construcción - Repetitivo");
        politica.setDescripcion("Flujo repetitivo que retorna a atención al cliente si hay rechazos");
        politica.setCategoria("PERMISOS");
        politica.setTipoFlujo(TipoFlujo.REPETITIVO);

        List<NodoActividad> pasos = Arrays.asList(
                crearPaso("RecepcionDocumentos", "ATENCION", TipoPaso.NORMAL, 1),
                crearPaso("RevisionTecnica", "TECNICO", TipoPaso.NORMAL, 2),
                crearPaso("RevisionLegal", "LEGAL", TipoPaso.DECISION, 3),
                crearPaso("AprobacionFinal", "DIRECCION", TipoPaso.NORMAL, 4),
                crearPaso("EmisionPermiso", "ATENCION", TipoPaso.END, 5)
        );

        politica.setPasos(pasos);
        repository.save(politica);
    }

    private void crearPoliticaParalela(PoliticaNegocioRepository repository) {
        PoliticaNegocio politica = new PoliticaNegocio();
        politica.setNombre("Trámite Fiscalización - Paralelo");
        politica.setDescripcion("Flujo paralelo donde evaluación y legal trabajan simultaneamente");
        politica.setCategoria("FISCALIZACION");
        politica.setTipoFlujo(TipoFlujo.PARALELO);

        NodoActividad paso1 = crearPaso("InicioTramite", "ATENCION", TipoPaso.NORMAL, 1);
        NodoActividad paso2 = crearPaso("Evaluacion", "TECNICO", TipoPaso.FORK, 2);
        paso2.setId("evaluacion");
        paso2.setSiguientePaso(Arrays.asList("evaluacion", "legal"));

        NodoActividad paso3 = crearPaso("Legal", "LEGAL", TipoPaso.NORMAL, 2);
        paso3.setId("legal");

        NodoActividad paso4 = crearPaso("UnionResultados", "DIRECCION", TipoPaso.JOIN, 3);

        NodoActividad paso5 = crearPaso("Resolucion", "ATENCION", TipoPaso.END, 4);

        politica.setPasos(Arrays.asList(paso1, paso2, paso3, paso4, paso5));
        repository.save(politica);
    }

    private NodoActividad crearPaso(String nombre, String departamento, TipoPaso tipo, int orden) {
        NodoActividad paso = new NodoActividad(nombre, departamento, tipo, orden);
        paso.setId("paso" + orden);
        return paso;
    }
}
