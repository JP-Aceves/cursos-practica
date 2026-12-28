export type Libro = {
  id: string
  titulo: string
  autor: string
  sinopsis: string
}

export type Resena = {
  id: string
  libroId: string
  autorId: string
  autorNombre: string
  texto: string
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

const resenas: Resena[] = [
  {
    id: '6d707347-6680-4f1b-a927-44cd6542562c',
    libroId: '08ef39a7-4d08-4e5c-9ba3-65f40ab2b8b8',
    autorId: 'u-ines',
    autorNombre: 'Inés',
    texto: 'El capítulo en que Augusto visita a Unamuno merece todo el libro.',
  },
  {
    id: '9e5d95fd-86ec-4ce5-94ff-f7adfb0c628e',
    libroId: '23888c98-d098-431b-a163-fa33aa212bf3',
    autorId: 'u-marcos',
    autorNombre: 'Marcos',
    texto: 'Lenta al principio y imposible de soltar a partir de la mitad.',
  },
]

export const almacen = {
  libros: {
    todos: async (): Promise<Libro[]> => libros,
    buscar: async (id: string): Promise<Libro | undefined> => libros.find((l) => l.id === id),
  },
  resenas: {
    deLibro: async (libroId: string): Promise<Resena[]> => resenas.filter((r) => r.libroId === libroId),
    crear: async (nueva: Omit<Resena, 'id'>): Promise<Resena> => {
      const resena = { ...nueva, id: crypto.randomUUID() }
      resenas.push(resena)
      return resena
    },
  },
}
