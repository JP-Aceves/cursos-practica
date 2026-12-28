import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import * as z from "zod";
import { servicioActual } from "@/lib/dal";
import { BotonVoto } from "@/components/boton-voto";
import { EstadoSugerencia } from "@/components/estado-sugerencia";
import { Badge } from "@/components/ui/badge";
import { ListaEsqueleto } from "@/components/lista-sugerencias";

async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // El segmento de la URL es una entrada que controla quien escribe la dirección.
  if (!z.uuid().safeParse(id).success) notFound();
  const servicio = await servicioActual();
  const s = await servicio.obtener(id);
  if (!s) notFound();
  return (
    <article className="grid gap-4">
      <h1 className="text-xl font-semibold">{s.titulo}</h1>
      <div className="flex flex-wrap gap-1">
        {s.etiquetas.map((e) => (
          <Badge key={e} variant="outline">
            {e}
          </Badge>
        ))}
      </div>
      <EstadoSugerencia id={s.id} estado={s.estado} titulo={s.titulo} puedeModerar={servicio.rol === "admin"} />
      <BotonVoto id={s.id} votos={s.votos} />
      <Link href="/" className="text-sm underline">
        Volver a la lista
      </Link>
    </article>
  );
}

export default function Pagina({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ListaEsqueleto />}>
      <Detalle params={params} />
    </Suspense>
  );
}
