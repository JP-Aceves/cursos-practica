async function leerBuzon(): Promise<never> {
  throw new TypeError('fetch failed');
}

async function cargarSugerencias() {
  try {
    await leerBuzon();
  } catch (error) {
    throw new Error('No se pudo cargar el buzón', { cause: error });
  }
}

try {
  await cargarSugerencias();
} catch (error) {
  if (error instanceof Error) {
    console.log(error.message);
    console.log(error.cause instanceof Error ? error.cause.message : error.cause);
  }
}
