import http from 'k6/http';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = { vus: 1, iterations: 3 };

export default function (): void {
  const intentos: number = 'tres';
  const res = http.get(`${URL_API}/salud`);
  console.log(`${intentos}: ${res.status}`);
}
