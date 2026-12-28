type Carga =
  | { fase: 'cargando' }
  | { fase: 'lista'; datos: string[] };

type SinFase = Omit<Carga, 'fase'>;
const sinNada: SinFase = {};
const conDatos: SinFase = { datos: ['a'] };
console.log(sinNada, conDatos);
