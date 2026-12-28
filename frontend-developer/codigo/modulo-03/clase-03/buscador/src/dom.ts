export function obtener<T extends Element>(selector: string, tipo: new () => T): T {
  const elemento = document.querySelector(selector);
  if (!(elemento instanceof tipo)) {
    throw new Error(`Falta ${selector} o no es un ${tipo.name}`);
  }
  return elemento;
}
