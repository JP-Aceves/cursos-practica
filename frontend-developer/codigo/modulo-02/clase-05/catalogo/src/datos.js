export const temasUnicos = (lecturas) => [...new Set(lecturas.map((l) => l.tema))];

export function agruparPorTema(lecturas) {
  const grupos = new Map();
  for (const l of lecturas) {
    grupos.set(l.tema, [...(grupos.get(l.tema) ?? []), l]);
  }
  return grupos;
}

export const filtrarPorTema = (lecturas, tema) =>
  tema === "" ? lecturas : lecturas.filter((l) => l.tema === tema);

export function crearLectura(datos) {
  return {
    id: crypto.randomUUID(),
    titulo: String(datos.get("titulo")).trim(),
    tema: String(datos.get("tema")).trim(),
    paginas: Number(datos.get("paginas")),
  };
}
