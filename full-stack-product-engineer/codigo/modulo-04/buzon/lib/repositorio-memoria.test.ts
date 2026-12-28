import { beforeAll, describe, expect, it } from "vitest";
import type { Repositorio } from "./repositorio";

let repo: Repositorio;

beforeAll(async () => {
  process.env.BUZON_RETARDO_MS = "0";
  process.env.BUZON_FALLOS = "0";
  repo = (await import("./repositorio-memoria")).repositorioMemoria;
});

const todas = { estado: "todas", q: "", archivadas: false, pagina: 1 } as const;

describe("repositorio en memoria", () => {
  it("ordena por votos y filtra por texto", async () => {
    const { filas: lista } = await repo.listar(todas);
    expect(lista[0]?.titulo).toBe("Modo oscuro en el panel");
    const { filas: csv } = await repo.listar({ ...todas, q: "csv" });
    expect(csv.map((s) => s.titulo)).toEqual(["Exportar sugerencias a CSV"]);
  });

  it("archivar saca la sugerencia de la lista", async () => {
    const [primera] = (await repo.listar(todas)).filas;
    await repo.archivar(primera!.id);
    expect((await repo.listar(todas)).filas.some((s) => s.id === primera!.id)).toBe(false);
    expect((await repo.listar({ ...todas, archivadas: true })).filas.length).toBe(1);
  });

  it("votar devuelve la sugerencia con un voto más", async () => {
    const [una] = (await repo.listar(todas)).filas;
    const despues = await repo.votar(una!.id);
    expect(despues.votos).toBe(una!.votos + 1);
  });
});
