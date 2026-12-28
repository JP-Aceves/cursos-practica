import { writeFileSync } from 'node:fs';

const notas = Array.from({ length: 300 }, (_, i) => ({
  id: `n${i + 1}`,
  texto: `Nota número ${i + 1}, con algo de texto repetido para comprimir bien`,
}));
writeFileSync('notas.json', JSON.stringify(notas, null, 2));
