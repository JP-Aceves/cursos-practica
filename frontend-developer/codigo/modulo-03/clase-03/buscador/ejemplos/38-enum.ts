enum Tema {
  Claro = 'claro',
  Oscuro = 'oscuro',
}
namespace Util {
  export const version = 1;
}
class Cesta {
  constructor(private items: string[]) {}
}
console.log(Tema.Claro, Util.version, new Cesta([]));
