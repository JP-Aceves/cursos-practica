enum Dificultad { facil, media, dura }

class Ruta {
  const Ruta({
    required this.id,
    required this.nombre,
    required this.km,
    required this.desnivel,
    required this.dificultad,
    this.aviso,
  });

  final int id;
  final String nombre;
  final double km;
  final int desnivel;
  final Dificultad dificultad;
  final String? aviso;

  int get minutos => (km / 5 * 60 + desnivel / 600 * 60).truncate();
}

String comoHoras(int m) => m < 60 ? '$m min' : '${m ~/ 60} h ${m % 60} min';

String comoKm(double km) => '${km.toStringAsFixed(1).replaceAll('.', ',')} km';

const rutas = [
  Ruta(id: 1, nombre: 'Laguna Negra', km: 8.4, desnivel: 320, dificultad: Dificultad.media),
  Ruta(id: 2, nombre: 'Hayedo de la Umbría', km: 5.2, desnivel: 140, dificultad: Dificultad.facil),
  Ruta(id: 3, nombre: 'Cresta del Alba', km: 14.6, desnivel: 1180, dificultad: Dificultad.dura, aviso: 'Nieve por encima de 1.900 m'),
  Ruta(id: 4, nombre: 'Molinos del río', km: 6.0, desnivel: 60, dificultad: Dificultad.facil),
  Ruta(id: 5, nombre: 'Collado de los Vientos', km: 11.3, desnivel: 740, dificultad: Dificultad.media),
  Ruta(id: 6, nombre: 'Paso de la Cabra', km: 9.8, desnivel: 910, dificultad: Dificultad.dura, aviso: 'Puente cortado'),
];
