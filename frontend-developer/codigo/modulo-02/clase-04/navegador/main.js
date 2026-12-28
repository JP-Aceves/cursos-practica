const URL_DATOS = "/lecturas.json";
const aviso = document.querySelector("#aviso");
const lista = document.querySelector("#lista");
const reintentar = document.querySelector("#reintentar");

async function pedirJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
  return res.json();
}

async function iniciar() {
  aviso.textContent = "Cargando…";
  reintentar.hidden = true;
  try {
    const lecturas = await pedirJSON(URL_DATOS);
    lista.replaceChildren(
      ...lecturas.map((l) => {
        const li = document.createElement("li");
        li.textContent = l.titulo;
        return li;
      }),
    );
    aviso.textContent = `${lecturas.length} lecturas`;
  } catch (error) {
    aviso.textContent = "No se ha podido cargar el catálogo.";
    reintentar.hidden = false;
    console.error(error.message);
  }
}

reintentar.addEventListener("click", iniciar);
iniciar();
