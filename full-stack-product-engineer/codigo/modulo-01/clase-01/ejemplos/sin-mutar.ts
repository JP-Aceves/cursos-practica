const votos = [4, 9, 1];

const ordenadaNueva = votos.toSorted((a, b) => b - a);
console.log(ordenadaNueva, votos);

const mutada = votos.sort((a, b) => b - a);
console.log(mutada === votos, votos);

const original = { titulo: 'Modo oscuro', etiquetas: ['interfaz'] };
const copiaSuperficial = { ...original };
const copiaProfunda = structuredClone(original);
copiaSuperficial.etiquetas.push('a');
copiaProfunda.etiquetas.push('b');
console.log(original.etiquetas);

try {
  structuredClone({ titulo: 'x', alAbrir: () => 1 });
} catch (error) {
  console.log(error instanceof Error ? `${error.name}: ${error.message}` : error);
}
