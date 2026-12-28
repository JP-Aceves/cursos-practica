import type { Options } from 'k6/options';

export const options: Options = { vus: 1, iterations: 2 };

export function setup(): void {
  throw new Error('el inicio de sesión falló');
}

export default function (): void {
  console.log('iteración');
}

export function teardown(): void {
  console.log('teardown');
}
