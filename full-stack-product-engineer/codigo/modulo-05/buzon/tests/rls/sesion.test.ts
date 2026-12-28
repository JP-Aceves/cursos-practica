import { createServerClient } from '@supabase/ssr';
import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import { PERSONAS, sinSesion } from './clientes.ts';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const correos: string[] = [];

afterAll(async () => {
  if (correos.length > 0) await sql`delete from auth.users where email in ${sql(correos)}`;
  await sql.end();
});

const base64url = (objeto: unknown) => Buffer.from(JSON.stringify(objeto)).toString('base64url');

// La cookie que escribe @supabase/ssr se llama sb-<primera parte del host>-auth-token: con
// 127.0.0.1 es sb-127-auth-token; con host.docker.internal, sb-host-auth-token.
const nombreCookie = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;

function clienteConCookie(valor: string) {
  return createServerClient(url, publicable, {
    cookies: { getAll: () => [{ name: nombreCookie, value: valor }], setAll() {} },
  });
}

describe('Qué función dice quién es el usuario', () => {
  it('con una cookie falsificada, getSession() cree y getClaims() no', async () => {
    const jwt = [
      base64url({ alg: 'ES256', typ: 'JWT' }),
      base64url({ sub: PERSONAS.ana.id, role: 'authenticated', email: PERSONAS.ana.email, exp: Math.floor(Date.now() / 1000) + 3600 }),
      'firma-falsa',
    ].join('.');
    const sesion = {
      access_token: jwt,
      refresh_token: 'x',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: PERSONAS.ana.id, email: PERSONAS.ana.email },
    };
    const supabase = clienteConCookie('base64-' + Buffer.from(JSON.stringify(sesion)).toString('base64url'));
    expect((await supabase.auth.getSession()).data.session?.user.email).toBe('ana@aurora.test');
    const claims = await supabase.auth.getClaims();
    expect(claims.data).toBeNull();
    expect(claims.error).not.toBeNull();
  });
});

describe('El perfil se crea con la cuenta', () => {
  async function registrar(correo: string, nombre?: string) {
    correos.push(correo);
    const supabase = sinSesion();
    const { data, error } = await supabase.auth.signUp({
      email: correo,
      password: 'una-clave-larga-123',
      options: nombre === undefined ? undefined : { data: { nombre } },
    });
    expect(error).toBeNull();
    const [perfil] = await sql`select nombre from public.profiles where id = ${data.user!.id}`;
    return perfil?.nombre;
  }

  it('usa el nombre que viene en los metadatos', async () => {
    expect(await registrar('elena@prueba.test', 'Elena')).toBe('Elena');
  });

  it('sin nombre, usa la parte del correo antes de la arroba', async () => {
    expect(await registrar('sin-nombre@prueba.test')).toBe('sin-nombre');
  });

  it('un nombre de 200 caracteres se recorta a 80: el registro no falla', async () => {
    expect((await registrar('largo@prueba.test', 'x'.repeat(200)))?.length).toBe(80);
  });

  it('Supabase Auth guarda la contraseña con bcrypt', async () => {
    const [fila] = await sql`select left(encrypted_password, 4) as prefijo from auth.users where email = 'elena@prueba.test'`;
    expect(fila?.prefijo).toBe('$2a$');
  });

  it('una contraseña de 9 caracteres no se acepta', async () => {
    const { error } = await sinSesion().auth.signUp({ email: 'corta@prueba.test', password: '123456789' });
    expect(error?.code).toBe('weak_password');
  });
});
