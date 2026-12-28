import { describe, expect, it } from "vitest";
import { comprobarAlta, leerAlta } from "./alta";

describe("leerAlta", () => {
  it("lee un FormData, con varias etiquetas, y descarta los campos ajenos", () => {
    const form = new FormData();
    form.append("$ACTION_KEY", "k123");
    form.append("titulo", "  Modo oscuro  ");
    form.append("etiquetas", "interfaz");
    form.append("etiquetas", "informes");
    expect(leerAlta(form)).toEqual({ titulo: "  Modo oscuro  ", etiquetas: ["interfaz", "informes"] });
  });

  it("lee un objeto y se queda solo con texto", () => {
    expect(leerAlta({ titulo: "Hola", etiquetas: ["otra", 5, null], votos: 999 })).toEqual({
      titulo: "Hola",
      etiquetas: ["otra"],
    });
    expect(leerAlta(null)).toEqual({ titulo: "", etiquetas: [] });
  });
});

describe("comprobarAlta", () => {
  it("recorta el título y acepta hasta cinco etiquetas", () => {
    const r = comprobarAlta({ titulo: "  Modo oscuro  ", etiquetas: ["a", "b", "c", "d", "e"] });
    expect(r.ok && r.datos.titulo).toBe("Modo oscuro");
  });

  it("devuelve un mensaje por campo", () => {
    const r = comprobarAlta({ titulo: "Hi", etiquetas: ["a", "b", "c", "d", "e", "f"] });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.titulo).toEqual(["El título necesita al menos 3 caracteres"]);
      expect(r.errores.etiquetas).toEqual(["Como máximo 5 etiquetas"]);
    }
  });
});
