// Imprime como árbol la última traza de Jaeger que contiene un span con ese nombre.
// Uso: JAEGER_URL=http://localhost:16686 node scripts/traza.ts taquilla.listar_eventos
const base = process.env.JAEGER_URL ?? 'http://localhost:16686';
const buscado = process.argv[2] ?? 'taquilla.listar_eventos';

type Span = { traceId: string; spanId: string; parentSpanId?: string; name: string; startTimeUnixNano: string; endTimeUnixNano: string };
type Dato = { result: { resourceSpans: { scopeSpans: { spans: Span[] }[] }[] } };

const ahora = new Date();
const desde = new Date(ahora.getTime() - 3_600_000).toISOString();
const q = new URLSearchParams({ 'query.service_name': 'taquilla-api', 'query.start_time_min': desde, 'query.start_time_max': ahora.toISOString(), 'query.num_traces': '200' });
const datos = (await (await fetch(`${base}/api/v3/traces?${q}`)).json()) as Dato;

const spans = datos.result.resourceSpans.flatMap((r) => r.scopeSpans.flatMap((s) => s.spans));
const idTraza = spans.findLast((s) => s.name === buscado)?.traceId;
if (!idTraza) throw new Error(`Ninguna traza tiene un span «${buscado}»`);
const de = spans.filter((s) => s.traceId === idTraza);

function imprimir(padre: string | undefined, nivel: number) {
  const hijos = de.filter((s) => (s.parentSpanId || undefined) === padre).sort((a, b) => Number(BigInt(a.startTimeUnixNano) - BigInt(b.startTimeUnixNano)));
  for (const s of hijos) {
    const ms = Number(BigInt(s.endTimeUnixNano) - BigInt(s.startTimeUnixNano)) / 1e6;
    console.log(`${'  '.repeat(nivel)}${s.name}  ${ms.toFixed(1)} ms`);
    imprimir(s.spanId, nivel + 1);
  }
}
console.log(`traza ${idTraza}`);
imprimir(undefined, 0);
