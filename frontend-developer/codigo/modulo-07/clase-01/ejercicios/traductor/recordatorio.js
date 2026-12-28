import { enviar } from './correo.js'

export function programarRecordatorio(destino, texto, minutos) {
  setTimeout(() => {
    enviar(destino, texto)
    console.log(`Recordatorio enviado a ${destino}`)
  }, minutos * 60_000)
}
