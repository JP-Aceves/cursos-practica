import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:senda_flutter/datos/estado.dart';
import 'package:senda_flutter/datos/ruta.dart';
import 'package:senda_flutter/main.dart';

class SinRed implements Repositorio {
  @override
  Future<List<Ruta>> todas() async => throw Exception('sin red');
}

Future<void> abrir(WidgetTester t, [Repositorio repo = const DeMuestra()]) async {
  await t.pumpWidget(ProviderScope(
    overrides: [repositorio.overrideWithValue(repo)],
    child: Senda(router: rutasDeLaApp()),
  ));
  await t.pumpAndSettle();
}

void main() {
  testWidgets('abre la ficha de la que pulsas', (t) async {
    await abrir(t);
    await t.tap(find.text('Laguna Negra'));
    await t.pumpAndSettle();
    expect(find.textContaining('320 m de subida'), findsOneWidget);
  });

  testWidgets('el filtro deja solo las duras', (t) async {
    await abrir(t);
    await t.tap(find.widgetWithText(ChoiceChip, 'Dura'));
    await t.pump();
    expect(find.text('Laguna Negra'), findsNothing);
    expect(find.text('Cresta del Alba'), findsOneWidget);
  });

  testWidgets('si falla la carga, lo dice', (t) async {
    await abrir(t, SinRed());
    expect(find.text('No se han podido cargar las rutas'), findsOneWidget);
  });

  testWidgets('cumple las guías de accesibilidad que trae Flutter', (t) async {
    final s = t.ensureSemantics();
    await abrir(t);
    await expectLater(t, meetsGuideline(androidTapTargetGuideline));
    await expectLater(t, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(t, meetsGuideline(textContrastGuideline));
    s.dispose();
  });
}
