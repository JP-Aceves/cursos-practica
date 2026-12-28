class Libreta {
  titulo: string;
  notas: string[] = [];
  constructor(titulo: string) { this.titulo = titulo; }
  rotulo() { return `${this.titulo}: ${this.notas.length}`; }
  rotuloFlecha = () => `${this.titulo}: ${this.notas.length}`;
}
const diario = new Libreta('Diario');
const suelta = diario.rotulo;
const sueltaFlecha = diario.rotuloFlecha;
try { suelta(); } catch (error) { console.log((error as Error).message); }
console.log(sueltaFlecha(), suelta.bind(diario)());
