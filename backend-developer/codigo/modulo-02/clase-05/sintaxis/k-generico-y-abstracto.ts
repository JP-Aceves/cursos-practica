abstract class Base<T> { abstract valor(): T; }
class Num extends Base<number> { override valor(): number { return 4; } }
function primero<T>(xs: T[]): T | undefined { return xs[0]; }
function buscar(): string | null { return 'no nulo'; }
const campo = buscar()!;
console.log(new Num().valor(), primero(['a']), campo.length, 3 as unknown as string);
