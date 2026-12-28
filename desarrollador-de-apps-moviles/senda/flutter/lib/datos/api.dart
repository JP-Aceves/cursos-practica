import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'estado.dart';
import 'ruta.dart';

enum Motivo { sinRed, servidor, datos }

class FalloDeRed implements Exception {
  const FalloDeRed(this.motivo, [this.estado]);
  final Motivo motivo;
  final int? estado;
}

Ruta rutaDeJson(Map<String, dynamic> j) => Ruta(
      id: j['id'] as int,
      nombre: j['nombre'] as String,
      km: (j['km'] as num).toDouble(),          // 6.0 puede llegar como 6
      desnivel: j['desnivel'] as int,
      dificultad: Dificultad.values.byName(j['dificultad'] as String),
      aviso: j['aviso'] as String?,
    );

class ConServidor implements Repositorio {
  const ConServidor(this._cliente, this._base);
  final http.Client _cliente;
  final Uri _base;

  @override
  Future<List<Ruta>> todas() async {
    final todas = <Ruta>[];
    int? despues = 0;
    while (despues != null) {
      final cuerpo = await _pedir(_base.replace(path: '/rutas', queryParameters: {'despues': '$despues'}));
      final pagina = _entender(() {
        final p = jsonDecode(cuerpo) as Map<String, dynamic>;
        return (rutas: [for (final r in p['rutas'] as List) rutaDeJson(r)], siguiente: p['siguiente'] as int?);
      });
      todas.addAll(pagina.rutas);
      despues = pagina.siguiente;
    }
    return todas;
  }

  /// Un `as` que no cuadra lanza TypeError; un enum que no existe, ArgumentError.
  T _entender<T>(T Function() leer) {
    try {
      return leer();
    } on FormatException {
      throw const FalloDeRed(Motivo.datos);
    } on TypeError {
      throw const FalloDeRed(Motivo.datos);
    } on ArgumentError {
      throw const FalloDeRed(Motivo.datos);
    }
  }

  Future<String> _pedir(Uri url) async {
    final http.Response r;
    try {
      r = await _cliente.get(url).timeout(const Duration(seconds: 10));
    } on http.ClientException {
      throw const FalloDeRed(Motivo.sinRed);
    } on TimeoutException {
      throw const FalloDeRed(Motivo.sinRed);
    }
    if (r.statusCode >= 300) throw FalloDeRed(Motivo.servidor, r.statusCode);
    return utf8.decode(r.bodyBytes);
  }
}
