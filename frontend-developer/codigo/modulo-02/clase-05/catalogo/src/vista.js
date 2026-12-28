export function pintarLista(ul, lecturas) {
  ul.replaceChildren(
    ...lecturas.map((l) => {
      const li = document.createElement("li");
      li.dataset.id = l.id;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.dataset.accion = "leida";
      boton.textContent = "Marcar como leída";
      li.append(`${l.titulo} (${l.tema}, ${l.paginas} págs.) `, boton);
      return li;
    }),
  );
}

export function pintarTemas(select, temas) {
  select.replaceChildren(
    new Option("Todos", ""),
    ...temas.map((tema) => new Option(tema, tema)),
  );
}
