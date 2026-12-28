export type EstadoLectura = 'por-leer' | 'leyendo' | 'leido';

export type Libro = {
  id: string;
  titulo: string;
  autor: string;
  estado: EstadoLectura;
  paginas: number;
  favorito: boolean;
};

export type Filtro = EstadoLectura | 'todos';

export type Orden = 'titulo' | 'autor' | 'paginas';
