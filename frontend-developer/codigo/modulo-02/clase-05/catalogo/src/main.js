import { pedirJSON } from "./api.js";
import { crearLectura, filtrarPorTema, temasUnicos } from "./datos.js";
import { pintarLista, pintarTemas } from "./vista.js";

const aviso = document.querySelector("#aviso");
const lista = document.querySelector("#lista");
const filtro = document.querySelector("#filtro");
const form = document.querySelector("#alta");
let lecturas = [];

function refrescar() {
  const visibles = filtrarPorTema(lecturas, filtro.value);
  pintarLista(lista, visibles);
  aviso.textContent = `${visibles.length} lecturas, ${temasUnicos(lecturas).length} temas`;
}

async function iniciar() {
  aviso.textContent = "Cargando…";
  try {
    lecturas = await pedirJSON("/lecturas.json");
    pintarTemas(filtro, temasUnicos(lecturas));
    refrescar();
  } catch (error) {
    aviso.textContent = "No se ha podido cargar el catálogo.";
    console.error(error);
  }
}

lista.addEventListener("click", (e) => {
  const boton = e.target.closest("button[data-accion='leida']");
  if (!boton) return;
  boton.closest("li").classList.toggle("leida");
});

filtro.addEventListener("change", refrescar);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  lecturas = [...lecturas, crearLectura(new FormData(form))];
  pintarTemas(filtro, temasUnicos(lecturas));
  form.reset();
  refrescar();
});

iniciar();
