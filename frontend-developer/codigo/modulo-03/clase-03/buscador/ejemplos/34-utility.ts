type Tarea = { id: string; titulo: string; hecha: boolean; creadaEn: Date };

type TareaNueva = Omit<Tarea, 'id' | 'creadaEn'>;
type CambiosTarea = Partial<TareaNueva>;
type Columna = Exclude<keyof Tarea, 'id'>;
type Resumen = Pick<Tarea, 'id' | 'titulo'>;
type PorColumna = Record<Columna, 'asc' | 'desc'>;

async function cargar() {
  return [{ id: '1', titulo: 'Leer', hecha: false, creadaEn: new Date() }] satisfies Tarea[];
}
type Devuelto = ReturnType<typeof cargar>;
type Cargado = Awaited<Devuelto>;

const nueva: TareaNueva = { titulo: 'Leer', hecha: false };
const cambios: CambiosTarea = { hecha: true };
const resumen: Resumen = { id: '1', titulo: 'Leer' };
const orden: PorColumna = { titulo: 'asc', hecha: 'desc', creadaEn: 'asc' };
const cargado: Cargado = [];
console.log(nueva, cambios, resumen, orden, cargado);

const malCambio: CambiosTarea = { hecho: true };
const malOrden: PorColumna = { titulo: 'asc', hecha: 'desc' };
console.log(malCambio, malOrden);
