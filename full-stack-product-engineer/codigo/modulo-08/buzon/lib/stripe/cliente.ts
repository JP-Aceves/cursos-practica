import Stripe from 'stripe';
import { entornoServidor } from '../../shared/env.ts';

// La versión de la API se fija aquí y no la decide la cuenta. Si el paquete `stripe` trae otra,
// esta línea deja de compilar: subir el paquete obliga a leer qué cambió.
const VERSION_API = '2026-11-18.endive';

// Solo lo que cambia entre el Stripe real y uno simulado (stripe-mock) o un cliente HTTP que anota las peticiones.
export type Destino = Pick<Stripe.StripeConfig, 'host' | 'port' | 'protocol' | 'httpClient'>;

export function crearClienteStripe(clave: string, destino?: Destino) {
  return new Stripe(clave, {
    apiVersion: VERSION_API,
    maxNetworkRetries: 2,
    timeout: 10_000,
    appInfo: { name: 'buzon', version: '0.1.0' },
    ...destino,
  });
}

// stripe-mock, el servidor simulado de Stripe, solo se admite con una clave de pruebas: una clave
// `live` nunca se desvía. (`NODE_ENV` no sirve de guarda: `next start` siempre lo pone en production.)
export function destinoSimulado(clave: string): Destino | undefined {
  const url = process.env.STRIPE_MOCK_URL;
  if (!url || !/^(sk|rk)_test_/.test(clave)) return undefined;
  const { hostname, port, protocol } = new URL(url);
  return { host: hostname, port: Number(port), protocol: protocol === 'https:' ? 'https' : 'http' };
}

// Un solo cliente de Stripe por proceso: lo comparten el webhook, las acciones y la reconciliación.
let compartido: Stripe | undefined;
export function clienteStripe(): Stripe {
  const clave = entornoServidor().STRIPE_SECRET_KEY;
  compartido ??= crearClienteStripe(clave, destinoSimulado(clave));
  return compartido;
}
