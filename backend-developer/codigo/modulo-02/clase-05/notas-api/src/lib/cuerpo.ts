export class CuerpoDemasiadoGrande extends Error {}

export async function leerCuerpo(origen: AsyncIterable<Buffer | string>, limite = 1_000_000): Promise<Buffer> {
  const trozos: Buffer[] = [];
  let total = 0;
  for await (const trozo of origen) {
    const buf = typeof trozo === 'string' ? Buffer.from(trozo) : trozo;
    total += buf.length;
    if (total > limite) throw new CuerpoDemasiadoGrande(`más de ${limite} bytes`);
    trozos.push(buf);
  }
  return Buffer.concat(trozos);
}
