import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { repositorio } from "@/lib/repositorio-actual";
import { BotonVoto } from "@/components/boton-voto";

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await repositorio.obtener(id);
  if (!s) notFound();
  return (
    <article className="grid gap-4">
      <h1 className="text-xl font-semibold">{s.titulo}</h1>
      <p className="text-sm">
        {s.estado} · {s.etiquetas.join(", ") || "sin etiquetas"}
      </p>
      <BotonVoto id={s.id} votos={s.votos} />
      <Link href="/" className="text-sm underline">
        Volver a la lista
      </Link>
    </article>
  );
}

export default function Pagina({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Detalle params={params} />
    </Suspense>
  );
}
