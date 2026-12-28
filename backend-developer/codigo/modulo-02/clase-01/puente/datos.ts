const nota = { id: 'n1', texto: 'Comprar pan', etiquetas: ['casa'], autor: { nombre: 'Ada' } };
const { texto, autor: { nombre }, ...resto } = nota;
const copia = { ...nota, texto: 'Comprar leche' };
console.log(texto, nombre, resto);
console.log(copia.texto, copia.etiquetas === nota.etiquetas);
console.log([10, 9, 1].sort(), [10, 9, 1].sort((x, y) => x - y));
console.log(nota === { ...nota }, JSON.stringify(nota) === JSON.stringify({ ...nota }));

const porId = new Map([['n1', 'Comprar pan']]);
porId.set('n2', 'Llamar a Ana');
console.log(porId.get('n2'), porId.get('zz'), porId.has('n1'), porId.size);
console.log(new Set(['casa', 'urgente', 'casa']));
