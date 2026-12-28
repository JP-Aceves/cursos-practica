// Uso: node scripts/cincuenta.ts [url-base]
// Crea un evento de aforo 10 y lanza 50 compras de una entrada a la vez.
const base = process.argv[2] ?? 'http://localhost:3000';
const json = { 'content-type': 'application/json' };

const creado = await fetch(`${base}/eventos`, {
  method: 'POST',
  headers: json,
  body: JSON.stringify({
    nombre: 'Aforo diez',
    lugar: 'Sala pequeña',
    fecha: '2027-03-01T20:00:00Z',
    aforo: 10,
    precioCentimos: 1000,
  }),
});
const evento = (await creado.json()) as { id: number };

const respuestas = await Promise.all(
  Array.from({ length: 50 }, (_, i) =>
    fetch(`${base}/compras`, {
      method: 'POST',
      headers: { ...json, 'idempotency-key': crypto.randomUUID() },
      body: JSON.stringify({ eventoId: evento.id, cantidad: 1, email: `cliente${i}@example.com` }),
    }),
  ),
);

const porEstado: Record<number, number> = {};
for (const r of respuestas) porEstado[r.status] = (porEstado[r.status] ?? 0) + 1;
console.log('Respuestas por código:', porEstado);

const final = (await (await fetch(`${base}/eventos/${evento.id}`)).json()) as { aforo: number; vendidas: number };
console.log(`Vendidas: ${final.vendidas} de ${final.aforo}`);
process.exitCode = final.vendidas > final.aforo ? 1 : 0;
