import http from 'k6/http';
import { check } from 'k6';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  vus: 1,
  iterations: 5,
  thresholds: { checks: ['rate>0.99'] },
};

export default function (): void {
  const res = http.get(`${URL_API}/productos/1`);
  check(res, { 'la ficha responde 200': (r) => r.status === '200' });
}
