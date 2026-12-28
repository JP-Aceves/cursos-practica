type Carga =
  | { fase: 'cargando' }
  | { fase: 'lista'; datos: string[] };

type SoloFase = Pick<Carga, 'fase'>;
type SinFase = Omit<Carga, 'fase'>;

const a: SoloFase = { fase: 'lista' };
const b: number = null as unknown as SinFase;
type MalPick = Pick<Carga, 'datos'>;
const c: Exclude<{ fase: string }, 'fase'> = { fase: 'x' };
console.log(a, b, c);
