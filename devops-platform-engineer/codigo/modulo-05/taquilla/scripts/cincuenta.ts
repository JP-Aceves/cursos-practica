// Uso: COOKIE='__Host-sid=…' node scripts/cincuenta.ts [url-base]
// Crea un evento de aforo 10 y lanza 50 compras de una entrada a la vez.
// La cookie es la de una sesión de administrador: crear el evento lo exige.
const base = process.argv[2] ?? 'http://localhost:3000';
const cookie = process.env.COOKIE;
if (!cookie) throw new Error('Falta COOKIE con la sesión de un administrador');
const json = { 'content-type': 'application/json', cookie };

const creado = await fetch(`${base}/eventos`, {
  method: 'POST',
  headers: json,
  body: JSON.stringify({
    nombre: 'Aforo diez',
    lugar: 'Sala pequeña',
    ciudad: 'Sevilla',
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
      body: JSON.stringify({ eventoId: evento.id, cantidad: 1 }),
    }),
  ),
);

const porEstado: Record<number, number> = {};
for (const r of respuestas) porEstado[r.status] = (porEstado[r.status] ?? 0) + 1;
console.log('Respuestas por código:', porEstado);
const creadas = porEstado[201] ?? 0;

const final = (await (await fetch(`${base}/eventos/${evento.id}`)).json()) as { aforo: number; vendidas: number };
console.log(`Compras creadas: ${creadas}. Vendidas según el evento: ${final.vendidas} de ${final.aforo}`);
// Fallo si se vendió de más o si lo que cuenta el evento no coincide con las compras creadas.
process.exitCode = creadas > final.aforo || creadas !== final.vendidas ? 1 : 0;
