import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:senda_flutter/datos/bateria.dart';
import 'package:senda_flutter/datos/ruta.dart';

void main() {
  final enlace = TestWidgetsFlutterBinding.ensureInitialized();
  final movil = enlace.defaultBinaryMessenger;
  tearDown(() => movil.setMockMethodCallHandler(canal, null));

  test('pregunta el nivel por su nombre', () async {
    movil.setMockMethodCallHandler(canal, (c) async => c.method == 'nivel' ? 18 : null);
    expect(await leerBateria(), 18);
  });

  test('si el móvil contesta con un error, no se sabe', () async {
    movil.setMockMethodCallHandler(canal, (_) async => throw PlatformException(code: 'sin_bateria'));
    expect(await leerBateria(), isNull);
  });

  test('si no hay nadie al otro lado, tampoco se cierra', () async {
    expect(await leerBateria(), isNull);
  });

  test('avisa en la larga y calla en la corta', () {
    expect(avisoDeBateria(rutas[2], 18), 'Te queda un 18 % de batería para 4 h 53 min');
    expect(avisoDeBateria(rutas[1], 18), isNull);
    expect(avisoDeBateria(rutas[2], 80), isNull);
  });
}
