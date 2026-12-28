import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { Webhook } from 'standardwebhooks';

// Un proveedor de formularios de mentira. Firma cada entrega con Standard Webhooks, reintenta con
// espera creciente si la respuesta no es 2xx y, si se le pide, repite entregas ya aceptadas,
// como haría un proveedor real cuando se le pierde la confirmación.
//
// Uso: node enviar.ts --url <endpoint> --secreto whsec_… --equipo <uuid> [--duplicados 1] [--intentos 4] [--espera 500]
const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    secreto: { type: 'string' },
    equipo: { type: 'string' },
    duplicados: { type: 'string', default: '0' },
    intentos: { type: 'string', default: '4' },
    espera: { type: 'string', default: '500' },
  },
});

if (!values.url || !values.secreto || !values.equipo) {
  console.error('Uso: node enviar.ts --url <endpoint> --secreto whsec_… --equipo <uuid> [--duplicados N] [--intentos N] [--espera ms]');
  process.exit(1);
}

const { url, secreto, equipo } = values;
const firmante = new Webhook(secreto);
const duplicados = Number(values.duplicados);
const intentos = Number(values.intentos);
const esperaBase = Number(values.espera);

const titulos = [
  'Café de especialidad en la oficina',
  'Un modo oscuro, por favor',
  'Avisar por correo cuando una sugerencia pasa a planificada',
];

async function entregar(id: string, cuerpo: string, etiqueta: string) {
  // Cada entrega lleva su marca de tiempo y su firma; el id es el mismo en todas.
  const ahora = new Date();
  const respuesta = await fetch(url!, {
    method: 'POST',
    body: cuerpo,
    headers: {
      'content-type': 'application/json',
      'webhook-id': id,
      'webhook-timestamp': String(Math.floor(ahora.getTime() / 1000)),
      'webhook-signature': firmante.sign(id, ahora, cuerpo),
    },
  }).catch((error: unknown) => ({ ok: false, status: 0, text: async () => String(error) }));
  console.log(`${id}  ${etiqueta}  ->  ${respuesta.status}  ${await respuesta.text()}`);
  return respuesta.ok;
}

for (const titulo of titulos) {
  const id = `msg_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
  const cuerpo = JSON.stringify({
    type: 'formulario.enviado',
    data: { equipo, titulo, etiquetas: ['formulario'] },
  });

  let aceptado = false;
  for (let intento = 1; intento <= intentos && !aceptado; intento += 1) {
    aceptado = await entregar(id, cuerpo, `intento ${intento}`);
    if (!aceptado && intento < intentos) {
      const espera = esperaBase * 2 ** (intento - 1) * (0.5 + Math.random());
      console.log(`${id}  sin 2xx: reintenta en ${Math.round(espera)} ms`);
      await new Promise((resuelto) => setTimeout(resuelto, espera));
    }
  }

  for (let copia = 1; aceptado && copia <= duplicados; copia += 1) {
    await entregar(id, cuerpo, `duplicado ${copia}`);
  }
}
