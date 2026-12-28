export type Dificultad = 'facil' | 'media' | 'dura';

export type Ruta = {
  id: number;
  nombre: string;
  km: number;
  desnivel: number;
  dificultad: Dificultad;
  aviso: string | null;
};

export const minutos = (r: Ruta) => Math.trunc((r.km / 5) * 60 + (r.desnivel / 600) * 60);

export const comoHoras = (m: number) => (m < 60 ? `${m} min` : `${Math.trunc(m / 60)} h ${m % 60} min`);

export const comoKm = (km: number) => `${km.toFixed(1).replace('.', ',')} km`;

export const RUTAS: Ruta[] = [
  { id: 1, nombre: 'Laguna Negra', km: 8.4, desnivel: 320, dificultad: 'media', aviso: null },
  { id: 2, nombre: 'Hayedo de la Umbría', km: 5.2, desnivel: 140, dificultad: 'facil', aviso: null },
  { id: 3, nombre: 'Cresta del Alba', km: 14.6, desnivel: 1180, dificultad: 'dura', aviso: 'Nieve por encima de 1.900 m' },
  { id: 4, nombre: 'Molinos del río', km: 6.0, desnivel: 60, dificultad: 'facil', aviso: null },
  { id: 5, nombre: 'Collado de los Vientos', km: 11.3, desnivel: 740, dificultad: 'media', aviso: null },
  { id: 6, nombre: 'Paso de la Cabra', km: 9.8, desnivel: 910, dificultad: 'dura', aviso: 'Puente cortado' },
];
