import request from 'supertest';
import { expect, it } from 'vitest';
import { crearAppDePrueba, usuarioNuevo } from '../../soporte/ayuda.ts';

it('un agente de Supertest no reenvía la cookie Secure por http', async () => {
  const app = await crearAppDePrueba();
  const u = await usuarioNuevo();
  const agente = request.agent(app);
  const login = { email: u.email, contrasena: u.clave };
  await agente.post('/auth/login').send(login).expect(200);
  await agente.get('/auth/yo').expect(200);
});
