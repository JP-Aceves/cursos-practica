import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../datos/estado.dart';
import '../datos/ruta.dart';

const _nombres = {null: 'Todas', Dificultad.facil: 'Fácil', Dificultad.media: 'Media', Dificultad.dura: 'Dura'};

class PantallaLista extends ConsumerWidget {
  const PantallaLista({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('Rutas')),
      body: switch (ref.watch(visibles)) {
        AsyncData(:final value) => Column(children: [
            const _Filtros(),
            Expanded(
              child: ListView.builder(
                itemCount: value.length,
                itemBuilder: (_, i) => FilaRuta(value[i]),
              ),
            ),
          ]),
        AsyncError() => const Center(child: Text('No se han podido cargar las rutas')),
        _ => const Center(child: CircularProgressIndicator()),
      },
    );
  }
}

class _Filtros extends ConsumerWidget {
  const _Filtros();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final puesto = ref.watch(filtro);
    return Container(
      padding: const EdgeInsets.all(12),
      alignment: Alignment.centerLeft,
      child: Wrap(spacing: 8, children: [
        for (final MapEntry(:key, :value) in _nombres.entries)
          ChoiceChip(
            label: Text(value),
            selected: puesto == key,
            onSelected: (_) => ref.read(filtro.notifier).poner(key),
          ),
      ]),
    );
  }
}

class FilaRuta extends StatelessWidget {
  const FilaRuta(this.ruta, {super.key});
  final Ruta ruta;

  @override
  Widget build(BuildContext context) {
    final datos = '${comoKm(ruta.km)} · ${comoHoras(ruta.minutos)}';
    return ListTile(
      title: Text(ruta.nombre),
      subtitle: Text.rich(TextSpan(text: datos, children: [
        if (ruta.aviso case final aviso?)
          TextSpan(text: '\n$aviso', style: const TextStyle(color: Color(0xFFA03000))),
      ])),
      onTap: () => context.push('/ruta/${ruta.id}'),
    );
  }
}
