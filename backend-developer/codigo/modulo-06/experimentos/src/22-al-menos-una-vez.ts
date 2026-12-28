import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

const STREAM = 'pedidos';
const GRUPO = 'facturacion';

// Ingenuo: hace el efecto (anotar la factura) y después confirma
async function procesarIngenuo(id: string, pedido: string) {
  await redis.rPush('facturas', pedido);
}

// Idempotente: anotar la factura y marcar el mensaje como hecho, en un solo paso.
// Si la marca ya estaba, no hace nada. (Vale porque el efecto vive en este mismo Redis.)
const UNA_VEZ = `
if redis.call('SET', KEYS[1], '1', 'NX') then
  redis.call('RPUSH', KEYS[2], ARGV[1])
  return 1
end
return 0`;
async function procesarIdempotente(id: string, pedido: string) {
  await redis.eval(UNA_VEZ, { keys: [`hecho:${id}`, 'facturas'], arguments: [pedido] });
}

async function prueba(nombre: string, procesar: (id: string, pedido: string) => Promise<void>) {
  await redis.flushDb();
  await redis.xAdd(STREAM, '*', { pedido: '42' });
  await redis.xGroupCreate(STREAM, GRUPO, '0');

  // w1 hace el efecto y se cae antes de confirmar
  const lote = await redis.xReadGroup(GRUPO, 'w1', { key: STREAM, id: '>' });
  const mensaje = lote![0]!.messages[0]!;
  await procesar(mensaje.id, mensaje.message.pedido!);
  // (aquí w1 muere: no hay xAck)

  await pausa(1100);
  const reclamados = await redis.xAutoClaim(STREAM, GRUPO, 'w2', 1000, '0-0');
  for (const m of reclamados.messages) {
    if (!m) continue;
    await procesar(m.id, m.message.pedido!);
    await redis.xAck(STREAM, GRUPO, m.id);
  }
  console.log({ nombre, facturasAnotadas: await redis.lRange('facturas', 0, -1) });
}

await prueba('consumidor ingenuo', procesarIngenuo);
await prueba('consumidor idempotente', procesarIdempotente);
await redis.flushDb();
await redis.close();
