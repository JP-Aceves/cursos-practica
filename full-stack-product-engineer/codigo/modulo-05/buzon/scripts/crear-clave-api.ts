import { crearClave } from '../lib/api/claves.ts';
import { clienteAdmin } from '../lib/supabase/admin.ts';

// Uso: node --env-file=.env.local scripts/crear-clave-api.ts <equipo-id> <usuario-id> "<nombre>"
// La clave completa sale una sola vez, por la salida estándar; en la base queda su huella.
const [equipoId, usuarioId, nombre] = process.argv.slice(2);
if (!equipoId || !usuarioId || !nombre) {
  console.error('Uso: crear-clave-api.ts <equipo-id> <usuario-id> "<nombre>"');
  process.exit(1);
}

const { clave, prefijo, hash } = crearClave();
const { error } = await clienteAdmin()
  .from('api_keys')
  .insert({ team_id: equipoId, creada_por: usuarioId, nombre, prefijo, hash });
if (error) {
  console.error(`No se pudo crear la clave: ${error.message}`);
  process.exit(1);
}
console.log(clave);
