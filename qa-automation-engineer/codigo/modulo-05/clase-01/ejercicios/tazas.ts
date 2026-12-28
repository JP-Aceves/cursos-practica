import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  vus: 1,
  iterations: 5,
  thresholds: { checks: ['rate>0.99'], http_reqs: ['count>1000'] },
};

export default function (): void {
  const res = http.get(`${URL_API}/productos?q=taza`);
  check(res, {
    'la búsqueda responde 200': (r) => r.status === 200,
    'la búsqueda devuelve tres tazas': (r) => {
      const datos = r.json('datos');
      return Array.isArray(datos) && datos.length === 3;
    },
  });
}
