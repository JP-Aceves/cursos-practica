export type Libro = { id: number; titulo: string; autor: string; precioCentimos: number };

const temas = ['Mar', 'Huerto', 'Ciudad', 'Montaña', 'Tren', 'Cocina', 'Río', 'Faro', 'Jardín', 'Taller'];
const autores = ['Inés Valdés', 'Mateo Ríos', 'Lucía Ferrer', 'Hugo Salas', 'Noa Prieto', 'Abel Cortés'];

export const libros: Libro[] = Array.from({ length: 3000 }, (_, i) => ({
  id: i + 1,
  titulo: `${temas[i % temas.length]} y memoria, volumen ${Math.floor(i / temas.length) + 1}`,
  autor: autores[i % autores.length],
  precioCentimos: 990 + ((i * 37) % 1500),
}));
