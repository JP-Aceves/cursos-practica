// Ejercicio 5: cuántas llamadas recibe la última capa cuando falla y cada capa reintenta.
// Amazon habla de «tres reintentos» por capa y cuenta 3 llamadas (3^5); Google suma el intento original (4^3).
// Las capas se llaman entre sí dentro del proceso; la última siempre devuelve 503 y cuenta lo que le llega.
import { pedir } from '../taquilla/src/externo.ts';

async function llamadasAlFondo(capas: number, intentosPorCapa: number, reintentaCada: boolean[]): Promise<number> {
  let alFondo = 0;
  // capa(i) llama a la capa i + 1; la última es la base de datos, que está caída
  const capa = (i: number) => async (): Promise<Response> => {
    if (i === capas) {
      alFondo += 1;
      return new Response('{}', { status: 503 });
    }
    const reintentos = reintentaCada[i] ? intentosPorCapa - 1 : 0;
    const { res } = await pedir('capa', { reintentos, dormir: async () => {}, llamar: capa(i + 1) });
    return res;
  };
  await capa(0)();
  return alFondo;
}

const cuenta = (intentos: number, capas: number) => intentos ** capas;
console.log('cuenta de Amazon, 3^5                         ->', cuenta(3, 5));
console.log('cuenta de Google, 4^3                         ->', cuenta(4, 3));

const siempre = (n: number) => Array.from({ length: n }, () => true);
console.log('simulado, 5 capas con 3 intentos cada una     ->', await llamadasAlFondo(5, 3, siempre(5)));
console.log('simulado, 3 capas con 4 intentos cada una     ->', await llamadasAlFondo(3, 4, siempre(3)));
console.log('simulado, 5 capas con 4 intentos cada una     ->', await llamadasAlFondo(5, 4, siempre(5)));
console.log('simulado, 5 capas, solo la primera reintenta  ->', await llamadasAlFondo(5, 3, [true, false, false, false, false]));
