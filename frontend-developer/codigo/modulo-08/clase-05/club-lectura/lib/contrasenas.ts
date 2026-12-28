import { argon2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const argon2Async = promisify(argon2)
const COSTE = { memory: 65536, passes: 3, parallelism: 4, tagLength: 32 }

const aBase64 = (b: Buffer) => b.toString('base64').replace(/=+$/, '')

function calcular(clave: string, sal: Buffer, c: typeof COSTE) {
  return argon2Async('argon2id', { message: clave, nonce: sal, ...c })
}

export async function hashear(clave: string) {
  const sal = randomBytes(16)
  const hash = await calcular(clave, sal, COSTE)
  const { memory: m, passes: t, parallelism: p } = COSTE
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${aBase64(sal)}$${aBase64(hash)}`
}

export async function verificar(clave: string, guardado: string) {
  const [, algoritmo, version, coste, sal, hash] = guardado.split('$')
  if (algoritmo !== 'argon2id' || version !== 'v=19') return false
  const [m, t, p] = coste.split(',').map((x) => Number(x.split('=')[1]))
  const esperado = Buffer.from(hash, 'base64')
  const obtenido = await calcular(clave, Buffer.from(sal, 'base64'), {
    memory: m,
    passes: t,
    parallelism: p,
    tagLength: esperado.length,
  })
  return timingSafeEqual(obtenido, esperado)
}
