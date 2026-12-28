import { createHmac, timingSafeEqual } from 'node:crypto';
import Stripe from 'stripe';

// La firma de Stripe con un secreto inventado: el SDK la genera, el SDK la verifica y a mano sale igual.
const secreto = 'whsec_secreto_inventado_para_el_ejemplo';
const stripe = new Stripe('sk_test_ejemplo');
const cuerpo = JSON.stringify({ id: 'evt_1', object: 'event', type: 'invoice.paid', data: { object: { id: 'in_1', customer: 'cus_1' } } });
const marca = 1_798_765_432;

const cabecera = stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto, timestamp: marca });
console.log('cabecera:', cabecera);

// A mano, como lo cuenta la documentación: HMAC-SHA256 de «t.cuerpo», con el secreto entero como clave.
const esperada = createHmac('sha256', secreto).update(`${marca}.${cuerpo}`).digest('hex');
const recibida = cabecera.split('v1=')[1] ?? '';
console.log('a mano coincide con el SDK:', timingSafeEqual(Buffer.from(esperada), Buffer.from(recibida)));

// `receivedAt` fija «ahora» a un segundo del mensaje: así el ejemplo no depende de la hora de hoy.
const ahora = marca * 1000 + 1000;
function intentar(titulo: string, payload: string, firma: string, clave = secreto, tolerancia?: number, momento = ahora) {
  try {
    const evento = stripe.webhooks.constructEvent(payload, firma, clave, tolerancia, undefined, momento);
    console.log(`${titulo}: ok, ${evento.type}`);
  } catch (error) {
    console.log(`${titulo}: ${error instanceof Error ? error.message.split('\n')[0] : error}`);
  }
}
intentar('cuerpo intacto', cuerpo, cabecera);
intentar('cuerpo reescrito con sangría', JSON.stringify(JSON.parse(cuerpo), null, 2), cabecera);
intentar('otro secreto', cuerpo, cabecera, 'whsec_otro');
intentar('diez minutos después', cuerpo, cabecera, secreto, undefined, ahora + 600_000);
intentar('tolerancia 0 (desactiva la comprobación de tiempo)', cuerpo, cabecera, secreto, 0, ahora + 600_000);
intentar('sin cabecera', cuerpo, '');
