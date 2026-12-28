const registro = [];
const anotar = (texto) => registro.push(texto);

const lista = document.querySelector("#lista");
const aviso = document.querySelector("#aviso");
console.log(typeof lista, lista.tagName, document.querySelectorAll("form input").length);

function pintar(lecturas) {
  lista.replaceChildren(
    ...lecturas.map((l) => {
      const li = document.createElement("li");
      li.dataset.id = l.id;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.dataset.accion = "leida";
      const icono = document.createElement("span");
      icono.textContent = "» ";
      boton.append(icono, "Marcar");
      li.append(l.titulo, " ", boton);
      return li;
    }),
  );
}

let lecturas = [
  { id: 1, titulo: "Dune" },
  { id: 2, titulo: "SICP" },
];
pintar(lecturas);
anotar("items: " + lista.children.length);

// textContent frente a innerHTML
const dato = '<img src="x" onerror="window.entro = true">';
aviso.textContent = dato;
anotar("textContent -> imgs: " + aviso.querySelectorAll("img").length);
aviso.innerHTML = dato;
anotar("innerHTML -> imgs: " + aviso.querySelectorAll("img").length);
aviso.textContent = "";

// un único manejador delegado
lista.addEventListener("click", (e) => {
  anotar(`target=${e.target.tagName} currentTarget=${e.currentTarget.tagName}`);
  const boton = e.target.closest("button[data-accion='leida']");
  if (!boton) return;
  boton.closest("li").classList.toggle("leida");
});
lista.querySelector("span").click();
anotar("clase: " + lista.firstElementChild.className);
lecturas = [...lecturas, { id: 3, titulo: "Ficciones" }];
pintar(lecturas);
lista.querySelectorAll("button")[2].click();
anotar("tercera: " + lista.children[2].className);
lista.children[0].click();

// onclick frente a addEventListener
const boton = document.createElement("button");
boton.onclick = () => anotar("onclick A");
boton.onclick = () => anotar("onclick B");
boton.click();
boton.addEventListener("click", () => anotar("listener 1"));
boton.addEventListener("click", () => anotar("listener 2"));
boton.click();
const darBaja = () => anotar("baja");
boton.addEventListener("click", darBaja);
boton.removeEventListener("click", () => anotar("baja"));
boton.removeEventListener("click", darBaja);
boton.click();

// formulario
const form = document.querySelector("#alta");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const datos = new FormData(form);
  const nueva = {
    id: crypto.randomUUID().length,
    titulo: String(datos.get("titulo")).trim(),
    paginas: Number(datos.get("paginas")),
  };
  anotar("alta: " + JSON.stringify(nueva));
  form.reset();
});
form.elements.titulo.value = "  Rayuela ";
form.elements.paginas.value = "600";
form.requestSubmit();
anotar("tras reset: '" + form.elements.titulo.value + "'");
anotar("sin required: " + form.checkValidity());

// diálogo
const ayuda = document.querySelector("#ayuda");
document.querySelector("#abrir").addEventListener("click", () => ayuda.showModal());
document.querySelector("#abrir").click();
anotar("dialog open: " + ayuda.open + " modal: " + ayuda.matches(":modal"));
ayuda.close();
anotar("window.entro: " + window.entro);

document.querySelector("#registro").textContent = registro.join("\n");
