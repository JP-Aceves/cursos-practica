import Link from "next/link";
import { repositorio } from "@/lib/repositorio-actual";
import { BotonVoto } from "@/components/boton-voto";

export async function ListaSugerencias() {
  const sugerencias = await repositorio.listar({ estado: "todas", q: "", archivadas: false });

  return (
    <ul className="grid gap-3">
      {sugerencias.map((s) => (
        <li key={s.id} className="flex items-start justify-between gap-4 rounded-lg border border-neutral-300 p-4">
          <div className="grid gap-1">
            <Link href={`/sugerencias/${s.id}`} className="font-medium hover:underline">
              {s.titulo}
            </Link>
            <p className="text-xs text-neutral-500">
              {s.estado} · {s.etiquetas.join(", ") || "sin etiquetas"}
            </p>
          </div>
          <BotonVoto id={s.id} votos={s.votos} />
        </li>
      ))}
    </ul>
  );
}
