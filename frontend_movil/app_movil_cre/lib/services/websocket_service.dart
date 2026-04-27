import 'dart:convert';
import 'package:stomp_dart_client/stomp_dart_client.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'api_service.dart';

/// Servicio de WebSocket + Notificaciones Push Locales
class WebSocketService {
  StompClient? _client;
  final FlutterLocalNotificationsPlugin _notifications = FlutterLocalNotificationsPlugin();
  
  String? _tramiteIdSeguido;
  Function(Tramite)? onTramiteActualizado;
  Function(String)? onDerivacion;

  WebSocketService() {
    _initNotifications();
  }

  /// Inicializar notificaciones locales
  Future<void> _initNotifications() async {
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const initSettings = InitializationSettings(android: androidSettings);
    await _notifications.initialize(initSettings);
  }

  /// Conectar al WebSocket del backend
  void conectar({required String tramiteId, Function(Tramite)? onUpdate, Function(String)? onDerivado}) {
    _tramiteIdSeguido = tramiteId;
    onTramiteActualizado = onUpdate;
    onDerivacion = onDerivado;

    desconectar(); // limpiar conexión previa

    _client = StompClient(
      config: StompConfig.sockJS(
        url: '${ApiService.baseUrl}/ws',
        onConnect: _onConnect,
        onWebSocketError: (error) => print('WS Error: $error'),
        onStompError: (frame) => print('STOMP Error: ${frame.body}'),
        reconnectDelay: const Duration(seconds: 3),
      ),
    );
    _client!.activate();
  }

  void _onConnect(StompFrame frame) {
    print('✅ WebSocket conectado');

    // Suscribirse a actualizaciones generales de trámites
    _client!.subscribe(
      destination: '/topic/tramites',
      callback: (frame) => _handleTramiteUpdate(frame),
    );

    // Suscribirse a cambios de estado
    _client!.subscribe(
      destination: '/topic/tramites/estado',
      callback: (frame) => _handleTramiteUpdate(frame),
    );

    // Suscribirse a derivaciones
    _client!.subscribe(
      destination: '/topic/tramites/derivacion',
      callback: (frame) {
        if (frame.body != null) {
          try {
            final data = jsonDecode(frame.body!);
            final tramiteId = data['tramiteId']?.toString();
            if (tramiteId == _tramiteIdSeguido) {
              final depto = data['departamento'] ?? 'Nuevo departamento';
              onDerivacion?.call(depto);
              _lanzarNotificacion(
                'Trámite derivado',
                'Su trámite fue derivado a: $depto',
              );
            }
          } catch (_) {}
        }
      },
    );
  }

  void _handleTramiteUpdate(StompFrame frame) {
    if (frame.body == null) return;
    try {
      final data = jsonDecode(frame.body!);
      final id = data['id']?.toString();
      if (id == _tramiteIdSeguido) {
        final tramite = Tramite.fromJson(data);
        onTramiteActualizado?.call(tramite);
        _lanzarNotificacion(
          '📋 Trámite actualizado',
          '${tramite.titulo} → ${tramite.estado} | ${tramite.pasoActualDepartamento ?? "En proceso"}',
        );
      }
    } catch (_) {}
  }

  /// Lanzar notificación push local
  Future<void> _lanzarNotificacion(String titulo, String cuerpo) async {
    const androidDetails = AndroidNotificationDetails(
      'tramite_channel',
      'Seguimiento de Trámites',
      channelDescription: 'Notificaciones de avance de trámites',
      importance: Importance.high,
      priority: Priority.high,
      ticker: 'Actualización',
      icon: '@mipmap/ic_launcher',
    );
    const details = NotificationDetails(android: androidDetails);
    await _notifications.show(
      DateTime.now().millisecondsSinceEpoch.remainder(100000),
      titulo,
      cuerpo,
      details,
    );
  }

  /// Desconectar
  void desconectar() {
    _client?.deactivate();
    _client = null;
  }
}
