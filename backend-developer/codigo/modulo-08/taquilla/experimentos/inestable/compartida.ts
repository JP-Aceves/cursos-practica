// Sin base propia por fichero: todos escriben en la plantilla,
// que global.ts migró.
import { inject } from 'vitest';

const administracion = inject('urlDeAdministracion');
process.env.DATABASE_URL = administracion.replace('/postgres', '/plantilla');
