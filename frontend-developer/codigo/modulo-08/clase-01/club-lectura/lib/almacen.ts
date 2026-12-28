export type Libro = {
  id: string
  titulo: string
  autor: string
  sinopsis: string
}

const libros: Libro[] = [
  {
    id: '08ef39a7-4d08-4e5c-9ba3-65f40ab2b8b8',
    titulo: 'Niebla',
    autor: 'Miguel de Unamuno',
    sinopsis: 'Augusto Pérez decide su vida a golpe de paseo y descubre que alguien más la escribe.',
  },
  {
    id: '23888c98-d098-431b-a163-fa33aa212bf3',
    titulo: 'La Regenta',
    autor: 'Leopoldo Alas «Clarín»',
    sinopsis: 'Ana Ozores se aburre en Vetusta, una ciudad donde todo el mundo opina de todos.',
  },
  {
    id: '56d9f0b1-bf6d-4a32-bf6d-6091911ea98a',
    titulo: 'Campos de Castilla',
    autor: 'Antonio Machado',
    sinopsis: 'Poemas de paisaje, de tiempo y de España escritos entre Soria y Baeza.',
  },
]

export const almacen = {
  libros: {
    todos: async (): Promise<Libro[]> => libros,
    buscar: async (id: string): Promise<Libro | undefined> => libros.find((l) => l.id === id),
  },
}
