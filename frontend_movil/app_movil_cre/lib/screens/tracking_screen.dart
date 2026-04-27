import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../services/websocket_service.dart';

class TrackingScreen extends StatefulWidget {
  final String tramiteId;
  const TrackingScreen({super.key, required this.tramiteId});

  @override
  State<TrackingScreen> createState() => _TrackingScreenState();
}

class _TrackingScreenState extends State<TrackingScreen> with TickerProviderStateMixin {
  Tramite? tramite;
  List<PasoHistorial> historial = [];
  bool cargando = true;
  String? error;
  final WebSocketService _wsService = WebSocketService();
  late AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this, duration: const Duration(seconds: 2),
    )..repeat(reverse: true);
    _cargarDatos();
    _conectarWebSocket();
  }

  @override
  void dispose() {
    _wsService.desconectar();
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _cargarDatos() async {
    setState(() { cargando = true; error = null; });
    try {
      final t = await ApiService.buscarTramite(widget.tramiteId);
      List<PasoHistorial> h = [];
      try { h = await ApiService.obtenerHistorial(widget.tramiteId); } catch (_) {}
      setState(() { tramite = t; historial = h; cargando = false; });
    } catch (e) {
      setState(() { error = e.toString().replaceAll('Exception: ', ''); cargando = false; });
    }
  }

  void _conectarWebSocket() {
    _wsService.conectar(
      tramiteId: widget.tramiteId,
      onUpdate: (t) {
        setState(() { tramite = t; });
        _cargarDatos(); // Recargar historial también
      },
      onDerivado: (depto) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('📋 Trámite derivado a: $depto'),
            backgroundColor: const Color(0xFF6366F1),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
        _cargarDatos();
      },
    );
  }

  Color _getEstadoColor(String estado) {
    switch (estado.toUpperCase()) {
      case 'PENDIENTE': return const Color(0xFFEF4444);
      case 'EN_PROCESO': return const Color(0xFFEAB308);
      case 'COMPLETADO': return const Color(0xFF22C55E);
      case 'FINALIZADO': return const Color(0xFF3B82F6);
      case 'RECHAZADO': return const Color(0xFF94A3B8);
      default: return const Color(0xFF6366F1);
    }
  }

  IconData _getEstadoIcon(String estado) {
    switch (estado.toUpperCase()) {
      case 'PENDIENTE': return Icons.schedule;
      case 'EN_PROCESO': return Icons.engineering;
      case 'COMPLETADO': return Icons.check_circle;
      case 'FINALIZADO': return Icons.verified;
      case 'RECHAZADO': return Icons.cancel;
      default: return Icons.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0F172A),
      body: SafeArea(
        child: cargando
            ? _buildLoading()
            : error != null
                ? _buildError()
                : _buildContent(),
      ),
    );
  }

  Widget _buildLoading() {
    return const Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          CircularProgressIndicator(color: Color(0xFF6366F1)),
          SizedBox(height: 16),
          Text('Buscando trámite...', style: TextStyle(color: Color(0xFF94A3B8))),
        ],
      ),
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Color(0xFFEF4444)),
            const SizedBox(height: 16),
            Text(error!, textAlign: TextAlign.center,
                style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 16)),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: () => Navigator.pop(context),
              icon: const Icon(Icons.arrow_back),
              label: const Text('Volver'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF334155),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildContent() {
    final t = tramite!;
    final estadoColor = _getEstadoColor(t.estado);

    return RefreshIndicator(
      onRefresh: _cargarDatos,
      color: const Color(0xFF6366F1),
      child: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
        children: [
          // ─── Back button ───
          Row(
            children: [
              IconButton(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.arrow_back_ios, color: Color(0xFF94A3B8), size: 20),
              ),
              const Spacer(),
              // Live indicator
              AnimatedBuilder(
                animation: _pulseController,
                builder: (_, __) => Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: Color.lerp(
                      const Color(0xFF22C55E).withOpacity(0.1),
                      const Color(0xFF22C55E).withOpacity(0.25),
                      _pulseController.value,
                    ),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFF22C55E).withOpacity(0.3)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 8, height: 8,
                        decoration: BoxDecoration(
                          color: const Color(0xFF22C55E),
                          shape: BoxShape.circle,
                          boxShadow: [BoxShadow(color: const Color(0xFF22C55E).withOpacity(0.6), blurRadius: 6)],
                        ),
                      ),
                      const SizedBox(width: 6),
                      const Text('En vivo', style: TextStyle(color: Color(0xFF86EFAC), fontSize: 12, fontWeight: FontWeight.w700)),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // ─── Estado Principal ───
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [estadoColor.withOpacity(0.15), estadoColor.withOpacity(0.05)],
                begin: Alignment.topLeft, end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: estadoColor.withOpacity(0.3)),
            ),
            child: Column(
              children: [
                Icon(_getEstadoIcon(t.estado), size: 48, color: estadoColor),
                const SizedBox(height: 12),
                Text(t.titulo,
                    style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800),
                    textAlign: TextAlign.center),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                  decoration: BoxDecoration(
                    color: estadoColor.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(50),
                  ),
                  child: Text(
                    t.estado.replaceAll('_', ' '),
                    style: TextStyle(color: estadoColor, fontWeight: FontWeight.w800, fontSize: 14, letterSpacing: 1),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // ─── Departamento Actual ───
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: const Color(0xFF1E293B),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF334155)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.business, color: Color(0xFF6366F1), size: 20),
                    SizedBox(width: 8),
                    Text('Departamento Actual',
                        style: TextStyle(color: Color(0xFF94A3B8), fontWeight: FontWeight.w700, fontSize: 12, letterSpacing: 1)),
                  ],
                ),
                const SizedBox(height: 12),
                Text(t.pasoActualDepartamento ?? 'Sin asignar',
                    style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('Paso: ${t.pasoActualNombre ?? "N/A"}',
                    style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 14)),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // ─── Información del trámite ───
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: const Color(0xFF1E293B),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF334155)),
            ),
            child: Column(
              children: [
                _infoRow('Solicitante', t.solicitante, Icons.person),
                _infoRow('Política', t.politicaNombre ?? 'Sin política', Icons.description),
                _infoRow('Prioridad', t.prioridad ?? 'MEDIA', Icons.flag),
                _infoRow('ID', t.id ?? widget.tramiteId, Icons.tag),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // ─── Timeline de Pasos ───
          if (historial.isNotEmpty) ...[
            const Padding(
              padding: EdgeInsets.only(bottom: 16),
              child: Text('Recorrido del Trámite',
                  style: TextStyle(color: Color(0xFFE2E8F0), fontSize: 16, fontWeight: FontWeight.w800)),
            ),
            ...historial.asMap().entries.map((entry) {
              final i = entry.key;
              final paso = entry.value;
              final esActual = i == tramite!.pasoActual;
              final esCompletado = i < tramite!.pasoActual;
              final color = esActual
                  ? const Color(0xFF6366F1)
                  : esCompletado
                      ? const Color(0xFF22C55E)
                      : const Color(0xFF475569);
              return _buildTimelineItem(paso, color, esActual, esCompletado, i == historial.length - 1);
            }),
          ],

          const SizedBox(height: 40),
        ],
      ),
    );
  }

  Widget _infoRow(String label, String value, IconData icon) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Icon(icon, size: 18, color: const Color(0xFF6366F1)),
          const SizedBox(width: 12),
          Text(label, style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13, fontWeight: FontWeight.w600)),
          const Spacer(),
          Flexible(
            child: Text(value,
                style: const TextStyle(color: Color(0xFFE2E8F0), fontSize: 13, fontWeight: FontWeight.w700),
                textAlign: TextAlign.end, overflow: TextOverflow.ellipsis),
          ),
        ],
      ),
    );
  }

  Widget _buildTimelineItem(PasoHistorial paso, Color color, bool esActual, bool esCompletado, bool esUltimo) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Línea vertical + punto
        SizedBox(
          width: 32,
          child: Column(
            children: [
              Container(
                width: esActual ? 20 : 14,
                height: esActual ? 20 : 14,
                decoration: BoxDecoration(
                  color: color,
                  shape: BoxShape.circle,
                  boxShadow: esActual ? [BoxShadow(color: color.withOpacity(0.5), blurRadius: 10)] : null,
                ),
                child: esCompletado
                    ? const Icon(Icons.check, size: 10, color: Colors.white)
                    : null,
              ),
              if (!esUltimo)
                Container(width: 2, height: 50, color: color.withOpacity(0.3)),
            ],
          ),
        ),
        const SizedBox(width: 12),
        // Contenido
        Expanded(
          child: Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: esActual ? color.withOpacity(0.1) : const Color(0xFF1E293B),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: esActual ? color.withOpacity(0.3) : const Color(0xFF334155)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(paso.nombre,
                    style: TextStyle(
                      color: esActual ? Colors.white : const Color(0xFFCBD5E1),
                      fontWeight: FontWeight.w700, fontSize: 14,
                    )),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.business, size: 14, color: Color(0xFF64748B)),
                    const SizedBox(width: 4),
                    Text(paso.departamento,
                        style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12)),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
