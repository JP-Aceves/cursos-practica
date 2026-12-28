import http from 'k6/http';
import { sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

const esperaDeBusqueda = new Trend('busqueda_espera_ms', true);
const busquedasVacias = new Counter('busquedas_vacias');
const encuentraLasTazas = new Rate('busqueda_encuentra_las_tazas');

export const options: Options = {
  vus: 2,
  duration: '10s',
  thresholds: {
    busqueda_espera_ms: ['p(95)<200'],
    busquedas_vacias: ['count==0'],
    busqueda_encuentra_las_tazas: ['rate==1'],
  },
};

export default function (): void {
  const res = http.get(`${URL_API}/productos?q=taza`);
  esperaDeBusqueda.add(res.timings.waiting);
  const datos = res.json('datos');
  const cuantos = Array.isArray(datos) ? datos.length : 0;
  if (cuantos === 0) busquedasVacias.add(1);
  encuentraLasTazas.add(cuantos === 2);
  sleep(1);
}
