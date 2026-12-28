import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'ruta.dart';

abstract interface class Repositorio {
  Future<List<Ruta>> todas();
}

class DeMuestra implements Repositorio {
  const DeMuestra();
  @override
  Future<List<Ruta>> todas() async => rutas;
}

final repositorio = Provider<Repositorio>((ref) => const DeMuestra());

final rutasProvider = FutureProvider<List<Ruta>>(
  (ref) => ref.watch(repositorio).todas(),
  retry: (veces, error) => null, // que el fallo se vea a la primera
);

class Filtro extends Notifier<Dificultad?> {
  @override
  Dificultad? build() => null;
  void poner(Dificultad? d) => state = d;
}

final filtro = NotifierProvider<Filtro, Dificultad?>(Filtro.new);

final visibles = Provider<AsyncValue<List<Ruta>>>((ref) {
  final f = ref.watch(filtro);
  return ref.watch(rutasProvider).whenData(
        (todas) => [for (final r in todas) if (f == null || r.dificultad == f) r],
      );
});
