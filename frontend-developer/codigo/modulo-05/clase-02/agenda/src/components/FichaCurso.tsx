type Props = { titulo: string; horas: number };

export function FichaCurso({ titulo, horas }: Props) {
  return (
    <article className="@container rounded-xl border border-slate-200 p-4">
      <div className="flex flex-col gap-3 @md:flex-row @md:justify-between">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <span className="text-sm text-slate-500">{horas} h</span>
      </div>
    </article>
  );
}
