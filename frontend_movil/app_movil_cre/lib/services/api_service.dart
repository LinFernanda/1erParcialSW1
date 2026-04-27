import 'dart:convert';
import 'package:http/http.dart' as http;

/// Modelo de TramiteInstancia que refleja el backend
class Tramite {
  final String? id;
  final String titulo;
  final String descripcion;
  final String solicitante;
  final String estado;
  final String? prioridad;
  final String? categoria;
  final int pasoActual;
  final String? pasoActualNombre;
  final String? pasoActualDepartamento;
  final String? politicaId;
  final String? politicaNombre;

  Tramite({
    this.id,
    required this.titulo,
    required this.descripcion,
    required this.solicitante,
    required this.estado,
    this.prioridad,
    this.categoria,
    required this.pasoActual,
    this.pasoActualNombre,
    this.pasoActualDepartamento,
    this.politicaId,
    this.politicaNombre,
  });

  factory Tramite.fromJson(Map<String, dynamic> json) {
    return Tramite(
      id: json['id'],
      titulo: json['titulo'] ?? '',
      descripcion: json['descripcion'] ?? '',
      solicitante: json['solicitante'] ?? '',
      estado: json['estado'] ?? 'DESCONOCIDO',
      prioridad: json['prioridad'],
      categoria: json['categoria'],
      pasoActual: json['pasoActual'] ?? 0,
      pasoActualNombre: json['pasoActualNombre'],
      pasoActualDepartamento: json['pasoActualDepartamento'],
      politicaId: json['politicaId'],
      politicaNombre: json['politicaNombre'],
    );
  }
}

/// Modelo de Paso del historial
class PasoHistorial {
  final String nombre;
  final String departamento;
  final String estado;
  final int orden;

  PasoHistorial({
    required this.nombre,
    required this.departamento,
    required this.estado,
    required this.orden,
  });

  factory PasoHistorial.fromJson(Map<String, dynamic> json) {
    return PasoHistorial(
      nombre: json['nombre'] ?? json['id'] ?? 'Paso',
      departamento: json['departamento'] ?? 'General',
      estado: json['estado'] ?? json['tipo'] ?? 'NORMAL',
      orden: json['orden'] ?? 0,
    );
  }
}

/// Servicio HTTP para consumir la API del backend
class ApiService {
  // Cambiar esta IP por la del servidor real
  // Para emulador Android: 10.0.2.2
  // Para dispositivo físico en la misma red: usar IP local del PC (ej: 192.168.x.x)
  static const String baseUrl = 'http://10.0.2.2:8080';

  /// Buscar un trámite por su ID
  static Future<Tramite> buscarTramite(String id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/tramites/$id'),
      headers: {'Content-Type': 'application/json'},
    );

    if (response.statusCode == 200) {
      return Tramite.fromJson(jsonDecode(response.body));
    } else if (response.statusCode == 404) {
      throw Exception('Trámite no encontrado. Verifique el ID ingresado.');
    } else {
      throw Exception('Error del servidor (${response.statusCode})');
    }
  }

  /// Obtener el paso actual del trámite
  static Future<Map<String, dynamic>> obtenerPasoActual(String tramiteId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/flujo/$tramiteId/paso-actual'),
      headers: {'Content-Type': 'application/json'},
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('No se pudo obtener el paso actual');
    }
  }

  /// Obtener historial de pasos del trámite
  static Future<List<PasoHistorial>> obtenerHistorial(String tramiteId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/flujo/$tramiteId/historial'),
      headers: {'Content-Type': 'application/json'},
    );

    if (response.statusCode == 200) {
      final List<dynamic> data = jsonDecode(response.body);
      return data.map((e) => PasoHistorial.fromJson(e)).toList();
    } else {
      return [];
    }
  }
}
