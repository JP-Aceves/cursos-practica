import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'pantallas/ficha.dart';
import 'pantallas/lista.dart';

GoRouter rutasDeLaApp() => GoRouter(routes: [
      GoRoute(path: '/', builder: (_, _) => const PantallaLista()),
      GoRoute(path: '/ruta/:id', builder: (_, s) => PantallaFicha(int.parse(s.pathParameters['id']!))),
    ]);

void main() => runApp(ProviderScope(child: Senda(router: rutasDeLaApp())));

class Senda extends StatelessWidget {
  const Senda({super.key, required this.router});
  final GoRouter router;

  @override
  Widget build(BuildContext context) => MaterialApp.router(
        title: 'Senda',
        theme: ThemeData(colorSchemeSeed: const Color(0xFF1F5F3F)),
        routerConfig: router,
      );
}
