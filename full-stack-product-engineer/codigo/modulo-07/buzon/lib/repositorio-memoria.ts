import { ErrorRepositorio, TAMANO_PAGINA, type Filtro, type Repositorio } from "./repositorio";
import { ordenarPorVotos, type EstadoSugerencia, type Sugerencia } from "../shared/sugerencias.ts";

type Registro = Sugerencia & { archivada: boolean };

const retardoMs = Number(process.env.BUZON_RETARDO_MS ?? 400);
const fallosLectura = Number(process.env.BUZON_FALLOS ?? 0.1);
const fallosEscritura = Number(process.env.BUZON_FALLOS_ESCRITURA ?? fallosLectura);

const semilla: Registro[] = [
  { id: "s-1", titulo: "Modo oscuro en el panel", votos: 12, estado: "planificada", etiquetas: ["interfaz"], archivada: false },
  { id: "s-2", titulo: "Exportar sugerencias a CSV", votos: 7, estado: "nueva", etiquetas: ["integraciones", "informes"], archivada: false },
  { id: "s-3", titulo: "La lista tarda en cargar", votos: 4, estado: "nueva", etiquetas: ["rendimiento"], archivada: false },
  { id: "s-4", titulo: "Avisar por correo de cada respuesta", votos: 2, estado: "descartada", etiquetas: ["integraciones"], archivada: false },
];

// Un solo almacén por proceso: Next.js puede cargar este módulo más de una vez.
const global = globalThis as unknown as { __buzon?: Map<string, Registro> };
const almacen = (global.__buzon ??= new Map(semilla.map((s) => [s.id, s])));

async function simular(escritura = false) {
  await new Promise((r) => setTimeout(r, retardoMs));
  if (Math.random() < (escritura ? fallosEscritura : fallosLectura)) {
    throw new ErrorRepositorio("El almacén no responde");
  }
}

function coincide(s: Registro, f: Filtro) {
  if (s.archivada !== f.archivadas) return false;
  if (f.estado !== "todas" && s.estado !== f.estado) return false;
  return s.titulo.toLowerCase().includes(f.q.toLowerCase());
}

function existente(id: string): Registro {
  const s = almacen.get(id);
  if (!s) throw new ErrorRepositorio("No existe esa sugerencia");
  return s;
}

function publica({ id, titulo, votos, estado, etiquetas }: Registro): Sugerencia {
  return { id, titulo, votos, estado, etiquetas };
}

export const repositorioMemoria: Repositorio = {
  async listar(filtro) {
    await simular();
    const todas = ordenarPorVotos([...almacen.values()].filter((s) => coincide(s, filtro)).map(publica));
    const desde = (filtro.pagina - 1) * TAMANO_PAGINA;
    return { filas: todas.slice(desde, desde + TAMANO_PAGINA), hayMas: todas.length > desde + TAMANO_PAGINA };
  },
  async obtener(id) {
    await simular();
    const s = almacen.get(id);
    return s ? publica(s) : null;
  },
  async crear(datos) {
    await simular(true);
    const nueva: Registro = { id: crypto.randomUUID(), ...datos, votos: 0, estado: "nueva", archivada: false };
    almacen.set(nueva.id, nueva);
    return publica(nueva);
  },
  async votar(id) {
    await simular(true);
    const nueva = { ...existente(id), votos: existente(id).votos + 1 };
    almacen.set(id, nueva);
    return publica(nueva);
  },
  async cambiarEstado(id, estado: EstadoSugerencia) {
    await simular(true);
    const nueva = { ...existente(id), estado };
    almacen.set(id, nueva);
    return publica(nueva);
  },
  async archivar(id) {
    await simular(true);
    almacen.set(id, { ...existente(id), archivada: true });
  },
  async borrar(id) {
    await simular(true);
    existente(id);
    almacen.delete(id);
  },
  async resumen() {
    await simular();
    const activas = [...almacen.values()].filter((s) => !s.archivada);
    return { total: activas.length, nuevas: activas.filter((s) => s.estado === "nueva").length };
  },
};
