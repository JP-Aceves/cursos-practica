import http from 'k6/http';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

console.log(`init: VU ${__VU}`);

export const options: Options = { vus: 2, iterations: 4 };

export function setup(): { salud: string } {
  const res = http.get(`${URL_API}/salud`);
  console.log(`setup: ${res.status}`);
  return { salud: String(res.json('estado')) };
}

export default function (datos: { salud: string }): void {
  console.log(`VU ${__VU}, iteración ${__ITER}: salud ${datos.salud}`);
}

export function teardown(datos: { salud: string }): void {
  console.log(`teardown: salud ${datos.salud}`);
}
