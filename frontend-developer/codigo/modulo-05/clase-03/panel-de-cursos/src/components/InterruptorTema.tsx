import { useState } from "react";
import { cn } from "../lib/cn";

type Tema = "claro" | "oscuro" | "sistema";

function temaGuardado(): Tema {
  const guardado = localStorage.getItem("theme");
  return guardado === "dark"
    ? "oscuro"
    : guardado === "light"
      ? "claro"
      : "sistema";
}

function aplicar(tema: Tema) {
  if (tema === "sistema") localStorage.removeItem("theme");
  else localStorage.setItem("theme", tema === "oscuro" ? "dark" : "light");
  const oscuro =
    tema === "oscuro" ||
    (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", oscuro);
}

const opciones: Tema[] = ["claro", "oscuro", "sistema"];

export function InterruptorTema() {
  const [tema, setTema] = useState<Tema>(temaGuardado);

  function elegir(nuevo: Tema) {
    aplicar(nuevo);
    setTema(nuevo);
  }

  return (
    <div
      role="group"
      aria-label="Tema"
      className="inline-flex rounded-ficha border border-borde p-1"
    >
      {opciones.map((opcion) => (
        <button
          key={opcion}
          type="button"
          aria-pressed={tema === opcion}
          onClick={() => elegir(opcion)}
          className={cn(
            "rounded-ficha px-3 py-1 text-sm capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca",
            tema === opcion && "bg-marca text-marca-contraste",
          )}
        >
          {opcion}
        </button>
      ))}
    </div>
  );
}
