import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../datos/bateria.dart';
import '../datos/estado.dart';
import '../datos/ruta.dart';

class PantallaFicha extends ConsumerWidget {
  const PantallaFicha(this.id, {super.key});
  final int id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ruta = ref.watch(rutasProvider).value?.where((r) => r.id == id).firstOrNull;
    final aviso = ruta == null ? null : avisoDeBateria(ruta, ref.watch(bateria).value);
    return Scaffold(
      appBar: AppBar(title: const Text('Ficha')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: ruta == null
            ? const Text('Ruta no encontrada')
            : Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 10, children: [
                Text(ruta.nombre, style: Theme.of(context).textTheme.headlineMedium),
                Text('${comoKm(ruta.km)}, ${ruta.desnivel} m de subida, ${comoHoras(ruta.minutos)}'),
                for (final a in [ruta.aviso, aviso].nonNulls) Text(a, style: const TextStyle(color: Color(0xFFA03000))),
              ]),
      ),
    );
  }
}
