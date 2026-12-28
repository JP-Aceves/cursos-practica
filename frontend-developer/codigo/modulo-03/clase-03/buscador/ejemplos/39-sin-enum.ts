const Tema = { Claro: 'claro', Oscuro: 'oscuro', Sistema: 'sistema' } as const;
type Tema = (typeof Tema)[keyof typeof Tema];

class Cesta {
  items: string[];
  constructor(items: string[]) {
    this.items = items;
  }
}

function aplicar(tema: Tema): string {
  return `tema ${tema}`;
}
console.log(aplicar(Tema.Oscuro), new Cesta(['a']));
console.log(aplicar('rojo'));
