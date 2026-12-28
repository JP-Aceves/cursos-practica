import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:senda_flutter/datos/api.dart';

ConServidor con(Future<http.Response> Function(http.Request) f) => ConServidor(MockClient(f), Uri.parse('https://api.senda.test'));
Matcher fallo(Motivo m) => throwsA(isA<FalloDeRed>().having((f) => f.motivo, 'motivo', m));

void main() {
  test('pide páginas y entiende un 6 sin decimales', () async {
    final repo = con((p) async {
      final primera = p.url.queryParameters['despues'] == '0';
      return http.Response.bytes(utf8.encode(
          '{"rutas":[{"id":${primera ? 4 : 5},"nombre":"Molinos del río","km":6,"desnivel":60,"dificultad":"facil","aviso":null}],"siguiente":${primera ? 4 : null}}'), 200);
    });
    final r = await repo.todas();
    expect(r.map((x) => x.id), [4, 5]);
    expect(r.first.km, 6.0);
  });

  test('cada fallo tiene su nombre', () async {
    await expectLater(con((_) async => throw http.ClientException('sin red')).todas(), fallo(Motivo.sinRed));
    await expectLater(con((_) async => http.Response('', 500)).todas(), fallo(Motivo.servidor));
    await expectLater(con((_) async => http.Response('<h1>Portal</h1>', 200)).todas(), fallo(Motivo.datos));
    await expectLater(con((_) async => http.Response('{"rutas":[{"id":"uno"}]}', 200)).todas(), fallo(Motivo.datos));
  });
}
