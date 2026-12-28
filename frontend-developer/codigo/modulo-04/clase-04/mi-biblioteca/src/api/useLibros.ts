import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Filtro, Libro } from '../tipos.ts';
import { librosKeys } from './claves.ts';
import { borrarLibro, cambiarLibro, crearLibro, getLibros } from './libros.ts';

export function useLibros(filtro: Filtro) {
  return useQuery({
    queryKey: librosKeys.lista(filtro),
    queryFn: ({ signal }) => getLibros(filtro, signal),
  });
}

export function useCrearLibro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: crearLibro,
    onSettled: () => qc.invalidateQueries({ queryKey: librosKeys.all }),
  });
}

export function useBorrarLibro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: borrarLibro,
    onSettled: () => qc.invalidateQueries({ queryKey: librosKeys.all }),
  });
}

export function useAlternarFavorito() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (libro: Libro) => cambiarLibro(libro.id, { favorito: !libro.favorito }),
    onMutate: async (libro) => {
      await qc.cancelQueries({ queryKey: librosKeys.listas });
      const previas = qc.getQueriesData<Libro[]>({ queryKey: librosKeys.listas });
      qc.setQueriesData<Libro[]>({ queryKey: librosKeys.listas }, (lista) =>
        lista?.map((l) => (l.id === libro.id ? { ...l, favorito: !l.favorito } : l)),
      );
      return { previas };
    },
    onError: (_error, _libro, contexto) => {
      contexto?.previas.forEach(([clave, datos]) => qc.setQueryData(clave, datos));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: librosKeys.all }),
  });
}
