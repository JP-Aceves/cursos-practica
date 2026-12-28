import { filtrar, ordenar } from './busqueda.ts';
import { obtener } from './dom.ts';
import { cargarLibros } from './red.ts';
import { CRITERIOS, ETIQUETAS, esCriterio, type Carga, type Libro } from './tipos.ts';
import { pintar } from './vista.ts';

const texto = obtener('#texto', HTMLInputElement);
const selector = obtener('#criterio', HTMLSelectElement);
const aviso = obtener('#aviso', HTMLParagraphElement);
const lista = obtener('#lista', HTMLUListElement);

selector.replaceChildren(
  ...CRITERIOS.map((criterio) => new Option(ETIQUETAS[criterio], criterio)),
);

let carga: Carga<Libro[]> = { fase: 'inicial' };

function refrescar(): void {
  if (carga.fase !== 'lista') {
    pintar(carga, aviso, lista);
    return;
  }
  const criterio = esCriterio(selector.value) ?? 'titulo';
  const datos = ordenar(filtrar(carga.datos, texto.value), criterio);
  pintar({ fase: 'lista', datos }, aviso, lista);
}

async function iniciar(): Promise<void> {
  carga = { fase: 'cargando' };
  refrescar();
  carga = await cargarLibros(import.meta.env.VITE_URL_LIBROS);
  refrescar();
}

texto.addEventListener('input', refrescar);
selector.addEventListener('change', refrescar);
lista.addEventListener('click', (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  objetivo.closest('button[data-accion="leida"]')?.closest('li')?.classList.toggle('leido');
});

void iniciar();
