import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { pool } from '../src/db.ts';
import { crearAppDePrueba, CLAVE, entrarComo, sesionDe, usuarioNuevo } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
beforeAll(async () => { app = await crearAppDePrueba(); });

const sesionesDe = async (usuarioId: string) =>
  (await pool.query('SELECT count(*)::int AS n FROM sesiones WHERE usuario_id = $1', [usuarioId])).rows[0].n;

describe('registro', () => {
  it('201, correo normalizado y nunca devuelve el hash', async () => {
    const res = await request(app).post('/auth/registro').send({ email: '  Nuevo@Example.com ', contrasena: CLAVE });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: 'nuevo@example.com', rol: 'usuario' });
    expect(JSON.stringify(res.body)).not.toContain('argon2id');
  });

  it('la política rechaza una contraseña corta o filtrada, y un rol no se puede pedir', async () => {
    const corta = await request(app).post('/auth/registro').send({ email: 'a1@example.com', contrasena: 'Ab1$xY9!' });
    expect([corta.status, corta.body.errors[0].pointer]).toEqual([422, '#/contrasena']);
    const filtrada = await request(app).post('/auth/registro').send({ email: 'a2@example.com', contrasena: 'password1234567' });
    expect(filtrada.body.errors[0].detail).toBe('Es una contraseña conocida: elige otra');
    const rol = await request(app).post('/auth/registro').send({ email: 'a3@example.com', contrasena: CLAVE, rol: 'admin' });
    expect([rol.status, rol.body.errors[0].pointer]).toEqual([422, '#/rol']);
  });

  it('un correo repetido da 409', async () => {
    const u = await usuarioNuevo();
    await request(app).post('/auth/registro').send({ email: u.email, contrasena: CLAVE }).expect(409);
  });
});

describe('sesión', () => {
  it('login: cookie con sus atributos, /auth/yo y logout que borra la fila', async () => {
    const u = await usuarioNuevo();
    const login = await request(app).post('/auth/login').send({ email: u.email, contrasena: u.clave });
    expect(login.headers['set-cookie']![0]).toMatch(/^__Host-sid=[\w-]{22}\.[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Strict$/);

    const agente = await sesionDe(app, u);
    const yo = await agente.get('/auth/yo').expect(200);
    expect(yo.body.email).toBe(u.email);
    expect(await sesionesDe(u.id)).toBe(2); // la del login de arriba y la del agente
    await agente.post('/auth/logout').expect(204);
    expect(await sesionesDe(u.id)).toBe(1);
    await agente.get('/auth/yo').expect(401);
  });

  it('usuario inexistente y contraseña mala dan exactamente la misma respuesta', async () => {
    const u = await usuarioNuevo();
    const mala = await request(app).post('/auth/login').send({ email: u.email, contrasena: 'no es esta' });
    const nadie = await request(app).post('/auth/login').send({ email: 'nadie@example.com', contrasena: 'no es esta' });
    expect(mala.status).toBe(401);
    const sinId = ({ requestId: _id, ...resto }: Record<string, unknown>) => resto;
    expect(sinId(mala.body)).toEqual(sinId(nadie.body));
  });

  it('cada login crea una sesión nueva y cierra la anterior del mismo navegador', async () => {
    const u = await usuarioNuevo();
    const agente = await sesionDe(app, u);
    await agente.post('/auth/login').send({ email: u.email, contrasena: u.clave }).expect(200);
    expect(await sesionesDe(u.id)).toBe(1);
  });

  it('caducan por inactividad y en absoluto', async () => {
    const { usuario, agente } = await entrarComo(app);
    await pool.query("UPDATE sesiones SET ultimo_uso = now() - interval '31 minutes' WHERE usuario_id = $1", [usuario.id]);
    await agente.get('/auth/yo').expect(401);
    const otra = await sesionDe(app, usuario);
    await pool.query("UPDATE sesiones SET expira_en = now() - interval '1 second' WHERE usuario_id = $1", [usuario.id]);
    await otra.get('/auth/yo').expect(401);
  });

  it('una cookie con el secreto cambiado no entra', async () => {
    const { agente } = await entrarComo(app);
    await agente.get('/auth/yo').expect(200);
    const rota = agente.cookie.slice(0, -3) + 'AAA';
    await request(app).get('/auth/yo').set('Cookie', rota).expect(401);
  });

  it('cambiar la contraseña cierra las demás sesiones y conserva la actual', async () => {
    const u = await usuarioNuevo();
    const a = await sesionDe(app, u);
    const b = await sesionDe(app, u);
    await a.post('/auth/contrasena').send({ actual: u.clave, nueva: 'otra frase bien larga y distinta' }).expect(204);
    await a.get('/auth/yo').expect(200);
    await b.get('/auth/yo').expect(401);
    await request(app).post('/auth/login').send({ email: u.email, contrasena: u.clave }).expect(401);
  });

  it('un hash de menos coste se rehace en el siguiente login correcto', async () => {
    const { hashPassword } = await import('../src/auth/password.ts');
    const u = await usuarioNuevo();
    const viejo = await hashPassword(u.clave, { memory: 8192, passes: 1, parallelism: 1 });
    await pool.query('UPDATE usuarios SET password_hash = $2 WHERE id = $1', [u.id, viejo]);
    await request(app).post('/auth/login').send({ email: u.email, contrasena: u.clave }).expect(200);
    const { rows } = await pool.query('SELECT password_hash FROM usuarios WHERE id = $1', [u.id]);
    expect(rows[0].password_hash).toMatch(/^argon2id\$19456,2,1\$/);
  });
});
