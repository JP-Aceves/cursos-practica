import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'ruta.dart';

const canal = MethodChannel('es.senda/bateria');

/// El tanto por ciento que queda, o null si el móvil no lo sabe decir.
Future<int?> leerBateria() async {
  try {
    return await canal.invokeMethod<int>('nivel');
  } on PlatformException {
    return null;
  } on MissingPluginException {
    return null; // esta plataforma no tiene el otro lado escrito
  }
}

final bateria = FutureProvider.autoDispose<int?>((ref) => leerBateria());

/// Un aviso solo cuando hay motivo: ruta larga y poca batería.
String? avisoDeBateria(Ruta ruta, int? nivel) =>
    nivel == null || nivel >= 40 || ruta.minutos < 180
        ? null
        : 'Te queda un $nivel % de batería para ${comoHoras(ruta.minutos)}';
