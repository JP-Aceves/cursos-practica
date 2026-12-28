import { sortBy } from 'lodash-es';

const conciertos = [
  { titulo: 'Cuarteto n.º 14', hora: '20:30' },
  { titulo: 'Quinteto con piano', hora: '19:00' },
  { titulo: 'Octeto', hora: '21:15' },
];

document.querySelector('#agenda').innerHTML = sortBy(conciertos, 'hora')
  .map((c) => `<li>${c.hora} ${c.titulo}</li>`)
  .join('');

document.querySelector('#ayuda').addEventListener('click', async () => {
  const { marked } = await import('marked');
  document.querySelector('#panel-ayuda').innerHTML = marked.parse('**Entradas** en taquilla desde las 18:00.');
});
