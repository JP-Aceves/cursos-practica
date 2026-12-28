import http from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  scenarios: {
    carga_media: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 10 },
        { duration: '30s', target: 10 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{ruta:busqueda}': ['p(95)<500'],
    'http_req_duration{ruta:carrito}': ['p(95)<500'],
  },
};

interface Datos {
  token: string;
}

export function setup(): Datos {
  const res = http.post(
    `${URL_API}/sesiones`,
    JSON.stringify({ correo: 'ana@colmado.test', contrasena: __ENV['COLMADO_CLAVE_ANA'] }),
    { headers: { 'content-type': 'application/json' } },
  );
  const token = res.json('token');
  if (res.status !== 200 || typeof token !== 'string') {
    throw new Error(`el inicio de sesión dio ${res.status}`);
  }
  return { token };
}

export default function (datos: Datos): void {
  const busqueda = http.get(`${URL_API}/productos?q=taza`, { tags: { ruta: 'busqueda' } });
  check(busqueda, { 'la búsqueda responde 200': (r) => r.status === 200 });

  const carrito = http.get(`${URL_API}/carrito`, {
    headers: { authorization: `Bearer ${datos.token}` },
    tags: { ruta: 'carrito' },
  });
  check(carrito, { 'el carrito responde 200': (r) => r.status === 200 });

  sleep(1);
}
