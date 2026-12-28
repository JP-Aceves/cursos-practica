import Stripe from 'stripe';
import { crearClienteStripe } from '../../lib/stripe/cliente.ts';

// Un Stripe contra stripe-mock que, además, guarda el cuerpo de cada petición que sale del SDK.
export function stripeConPeticiones() {
  const url = new URL(process.env.STRIPE_MOCK_URL!);
  const interno = Stripe.createNodeHttpClient();
  const peticiones: { metodo: string; ruta: string; cuerpo: URLSearchParams }[] = [];
  const stripe = crearClienteStripe('sk_test_mock', {
    host: url.hostname,
    port: Number(url.port),
    protocol: 'http',
    httpClient: {
      getClientName: () => 'registro',
      makeRequest: (host, port, ruta, metodo, cabeceras, datos, protocolo, tiempo) => {
        peticiones.push({ metodo, ruta, cuerpo: new URLSearchParams(datos) });
        return interno.makeRequest(host, port, ruta, metodo, cabeceras, datos, protocolo, tiempo);
      },
    },
  });
  return { stripe, peticiones };
}
