import { useState } from "react";
import { Boton } from "./Boton";

type Props = { titulo: string; horas: number; onQuitar: () => void };

export function FichaCurso({ titulo, horas, onQuitar }: Props) {
  const [favorito, setFavorito] = useState(false);

  return (
    <article className="@container rounded-ficha border border-borde p-4">
      <div className="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <p className="text-sm opacity-80">{horas} h</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setFavorito(!favorito)} className="size-4">
            <svg viewBox="0 0 16 16" fill={favorito ? "currentColor" : "none"} stroke="currentColor">
              <path d="M8 14 2 8a4 4 0 0 1 6-5 4 4 0 0 1 6 5z" />
            </svg>
          </button>
          <Boton tono="secundario" tamano="m" className="@md:shrink-0">
            Abrir curso
          </Boton>
          <Boton tono="secundario" tamano="m" onClick={onQuitar}>
            Quitar
          </Boton>
        </div>
      </div>
    </article>
  );
}
