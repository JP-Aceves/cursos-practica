import http from 'k6/http';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  vus: 1,
  iterations: 5,
  thresholds: { 'http_req_duration{ruta:perfil}': ['p(95)<1'] },
};

export default function (): void {
  http.get(`${URL_API}/productos/1`, { tags: { ruta: 'ficha' } });
}
