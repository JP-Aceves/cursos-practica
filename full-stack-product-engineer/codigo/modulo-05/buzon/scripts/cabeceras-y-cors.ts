import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { validator } from 'hono/validator';

// 1. validator('header'): las cabeceras llegan en minúsculas.
const cabeceras = new Hono();
cabeceras.get(
  '/con-mayusculas',
  validator('header', (valores) => ({ clave: valores['Idempotency-Key'] })),
  (c) => c.json(c.req.valid('header')),
);
cabeceras.get(
  '/con-minusculas',
  validator('header', (valores) => ({ clave: valores['idempotency-key'] })),
  (c) => c.json(c.req.valid('header')),
);
for (const ruta of ['/con-mayusculas', '/con-minusculas']) {
  const respuesta = await cabeceras.request(ruta, { headers: { 'Idempotency-Key': 'abc-123' } });
  console.log(ruta, respuesta.status, await respuesta.text());
}

// 2. cors(): sin él no hay cabeceras CORS; con él, solo el origen que se declara.
const conCors = new Hono();
conCors.use(cors({ origin: ['https://socio.example'], allowHeaders: ['authorization', 'content-type'] }));
conCors.get('/dato', (c) => c.json({ ok: true }));
for (const origen of ['https://socio.example', 'https://otra.example']) {
  const previa = await conCors.request('/dato', {
    method: 'OPTIONS',
    headers: {
      origin: origen,
      'access-control-request-method': 'GET',
      'access-control-request-headers': 'authorization',
    },
  });
  console.log(origen, previa.status, previa.headers.get('access-control-allow-origin'));
}
