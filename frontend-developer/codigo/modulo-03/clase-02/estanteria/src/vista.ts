import type { Carga, Libro } from './tipos.ts';

export function rotulo(carga: Carga<Libro[]>): string {
  switch (carga.fase) {
    case 'inicial':
      return 'Escribe y pulsa buscar';
    case 'cargando':
      return 'Buscando…';
    case 'error':
      return `No se pudo cargar: ${carga.motivo}`;
    case 'lista':
      return `${carga.datos.length} resultados`;
    default: {
      const imposible: never = carga;
      return imposible;
    }
  }
}

export function pintar(carga: Carga<Libro[]>, aviso: HTMLElement, lista: HTMLElement): void {
  aviso.textContent = rotulo(carga);
  const libros = carga.fase === 'lista' ? carga.datos : [];
  lista.replaceChildren(
    ...libros.map((libro) => {
      const li = document.createElement('li');
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.dataset.accion = 'leida';
      boton.textContent = 'Marcar como leído';
      li.append(`${libro.titulo} (${libro.tema}, ${libro.paginas} págs.) `, boton);
      return li;
    }),
  );
}
