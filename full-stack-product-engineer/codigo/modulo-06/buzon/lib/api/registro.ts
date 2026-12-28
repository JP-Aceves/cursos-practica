import { pino, type DestinationStream, type Logger } from 'pino';

// `redact` oculta la cabecera con la clave y cualquier cookie antes de escribir la línea.
export function crearRegistro(destino?: DestinationStream): Logger {
  return pino(
    {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: { paths: ['cabeceras.authorization', 'cabeceras.cookie'], censor: '[oculto]' },
    },
    destino,
  );
}
