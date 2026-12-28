import { Boton } from "./Boton";

type Props = { titulo: string; horas: number };

export function FichaCurso({ titulo, horas }: Props) {
  return (
    <article className="@container rounded-ficha border border-borde p-4">
      <div className="flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <p className="text-sm opacity-80">{horas} h</p>
        </div>
        <Boton tono="secundario" tamano="m" className="@md:shrink-0">
          Abrir curso
        </Boton>
      </div>
    </article>
  );
}
