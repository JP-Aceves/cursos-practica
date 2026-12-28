class Nota {
  private texto: string;
  readonly id: string;
  constructor(texto: string) { this.texto = texto; this.id = 'n1'; }
  ver(): string { return this.texto; }
}
console.log('private y readonly en un campo:', new Nota('hola').ver());
