import 'package:flutter_test/flutter_test.dart';
import 'package:app_movil_cre/main.dart';

void main() {
  testWidgets('App loads correctly', (WidgetTester tester) async {
    await tester.pumpWidget(const SeguimientoApp());
    expect(find.text('Seguimiento de\nTrámites'), findsOneWidget);
  });
}
