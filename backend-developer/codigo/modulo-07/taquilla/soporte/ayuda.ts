import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { pino } from 'pino';
import { crearApp } from '../src/app.ts';
import { hashPassword } from '../src/auth/password.ts';
import { crearUsuario } from '../src/auth/usuarios.ts';
import { cerrarCola } from '../src/colas.ts';
import { cerrarRedis, conectarRedis } from '../src/redis.ts';

export const CLAVE = 'una frase larga para entrar'; // 27 caracteres, sin símbolos

export async function arrancar(opciones: Parameters<typeof crearApp>[0] = {}) {
  await conectarRedis(); // sin REDIS_URL no hace nada
  // El límite general se sube: los tests hacen cientos de peticiones desde la misma IP
  const app = crearApp({ logger: pino({ level: 'silent' }), limiteGeneral: { limit: 100_000, windowMs: 60_000 },
    limiteDeRegistro: { limit: 100_000, windowMs: 60_000 }, ...opciones });
  const servidor = app.listen(0);
  const url = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  return { app, url, cerrar: async () => {
      await new Promise<void>((ok) => servidor.close(() => ok()));
      await cerrarCola();
      await cerrarRedis();
    },
  };
}

export async function usuarioNuevo(rol: 'usuario' | 'admin' = 'usuario') {
  const email = `${randomUUID().slice(0, 8)}@example.com`;
  const usuario = await crearUsuario(email, await hashPassword(CLAVE), rol);
  return { ...usuario, clave: CLAVE };
}

// Un cliente con su propio «bote» de cookies, como un navegador.
export class Cliente {
  cookie = '';
  url: string;
  constructor(url: string) {
    this.url = url;
  }

  async pedir(metodo: string, ruta: string, cuerpo?: unknown, cabeceras: Record<string, string> = {}) {
    const res = await fetch(this.url + ruta, {
      method: metodo,
      headers: {
        ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }),
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...cabeceras,
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    for (const linea of res.headers.getSetCookie()) {
      const [par] = linea.split(';');
      const [nombre, valor] = par!.split('=');
      this.cookie = valor ? `${nombre}=${valor}` : '';
    }
    const texto = await res.text();
    return { status: res.status, cabeceras: res.headers, cuerpo: texto ? JSON.parse(texto) : undefined };
  }

  async entrar(email: string, contrasena: string) {
    const r = await this.pedir('POST', '/auth/login', { email, contrasena });
    if (r.status !== 200) throw new Error(`login ${r.status}`);
    return r;
  }
}
