type Nota = { id: string; texto: string; etiqueta?: string };
interface Usuario { nombre: string; notas: Nota[] }
const Estado = { Abierta: 'abierta', Cerrada: 'cerrada' } as const;
type Estado = (typeof Estado)[keyof typeof Estado];
type Resultado = { ok: true; nota: Nota } | { ok: false; motivo: string };

function describir(r: Resultado): string {
  if (r.ok) return `nota ${r.nota.id}`;
  return `error: ${r.motivo}`;
}

const usuario: Usuario = { nombre: 'Ada', notas: [{ id: 'n1', texto: 'hola' }] };
const estado: Estado = Estado.Abierta;
console.log(usuario.nombre, estado, describir({ ok: true, nota: usuario.notas[0]! }), describir({ ok: false, motivo: 'vacía' }));

const crudo: unknown = JSON.parse('{"texto":"hola"}');
if (typeof crudo === 'object' && crudo !== null && 'texto' in crudo) {
  console.log(crudo.texto);
}
