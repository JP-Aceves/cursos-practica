import { aviso, campoTexto, formulario, lista } from './dom.ts';
import { cargarLibros } from './red.ts';
import { pintar } from './vista.ts';

const form = formulario();
const texto = campoTexto();
const zonaAviso = aviso();
const zonaLista = lista();

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  pintar({ fase: 'cargando' }, zonaAviso, zonaLista);
  const carga = await cargarLibros('/libros.json');
  if (carga.fase !== 'lista') {
    pintar(carga, zonaAviso, zonaLista);
    return;
  }
  const buscado = texto.value.trim().toLowerCase();
  const datos = carga.datos.filter((libro) => libro.titulo.toLowerCase().includes(buscado));
  pintar({ fase: 'lista', datos }, zonaAviso, zonaLista);
});

zonaLista.addEventListener('click', (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const boton = objetivo.closest('button[data-accion="leida"]');
  boton?.closest('li')?.classList.toggle('leido');
});

pintar({ fase: 'inicial' }, zonaAviso, zonaLista);
