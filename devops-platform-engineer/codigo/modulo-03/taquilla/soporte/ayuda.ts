import { randomUUID } from 'node:crypto';
import { pino } from 'pino';
import request from 'supertest';
import { crearEvento } from '../src/almacen.ts';
import { crearApp } from '../src/app.ts';
import { hashPassword } from '../src/auth/password.ts';
import { crearUsuario } from '../src/auth/usuarios.ts';
import type { DatosDeEvento } from '../src/esquemas.ts';
import { conectarRedis } from '../src/redis.ts';

type Opciones = Parameters<typeof crearApp>[0];
type Rol = 'usuario' | 'admin';

// 27 caracteres, sin símbolos
export const CLAVE = 'una frase larga para entrar';

// El límite general se sube: los tests hacen cientos de peticiones
// desde la misma IP.
const SIN_LIMITE = { limit: 100_000, windowMs: 60_000 };

// La app sin puerto: Supertest la enlaza a uno efímero en cada petición.
export async function crearAppDePrueba(opciones: Opciones = {}) {
  await conectarRedis();
  return crearApp({
    logger: pino({ level: 'silent' }),
    limiteGeneral: SIN_LIMITE,
    limiteDeRegistro: SIN_LIMITE,
    ...opciones,
  });
}

export type App = Awaited<ReturnType<typeof crearAppDePrueba>>;

// Argon2id es lento a propósito: se calcula una vez y todos los
// usuarios de prueba comparten hash.
const hashDeLaClave = await hashPassword(CLAVE);

export async function usuarioNuevo(rol: Rol = 'usuario') {
  const email = `${randomUUID().slice(0, 8)}@example.com`;
  const usuario = await crearUsuario(email, hashDeLaClave, rol);
  return { ...usuario, clave: CLAVE };
}

type Credenciales = { email: string; clave: string };

// Un agente de Supertest no reenvía por http una cookie Secure, y
// __Host-sid lo es: se entra con un login normal y la cookie se copia
// a mano como cabecera por defecto del agente.
export async function sesionDe(app: App, usuario: Credenciales) {
  const login = await request(app)
    .post('/auth/login')
    .send({ email: usuario.email, contrasena: usuario.clave })
    .expect(200);
  const cookie = login.headers['set-cookie']![0]!.split(';')[0]!;
  const agente = request.agent(app).set('Cookie', cookie);
  return Object.assign(agente, { cookie });
}

// Un usuario nuevo y su sesión, de una vez.
export async function entrarComo(app: App, rol: Rol = 'usuario') {
  const usuario = await usuarioNuevo(rol);
  return { usuario, agente: await sesionDe(app, usuario) };
}

// El cuerpo de un POST /eventos válido
export const evento = (extra: Record<string, unknown> = {}) => ({
  nombre: 'Concierto',
  lugar: 'Sala',
  ciudad: 'Sevilla',
  fecha: '2027-04-01T20:00:00Z',
  aforo: 20,
  precioCentimos: 1000,
  ...extra,
});

// Un evento ya guardado en la base, sin pasar por la API.
export const sembrarEvento = (extra: Partial<DatosDeEvento> = {}) =>
  crearEvento({
    ...evento(),
    estado: 'publicado',
    detalles: {},
    ...extra,
  } as DatosDeEvento);
