import Link from "next/link";
import { repositorio } from "@/lib/repositorio-actual";
import type { Filtro } from "@/lib/repositorio";
import { BotonVoto } from "@/components/boton-voto";
import { EstadoSugerencia } from "@/components/estado-sugerencia";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export async function ListaSugerencias({ filtro }: { filtro: Filtro }) {
  const sugerencias = await repositorio.listar(filtro);

  if (sugerencias.length === 0) {
    const hayFiltro = filtro.q !== "" || filtro.estado !== "todas";
    return hayFiltro ? (
      <p className="rounded-lg border p-6 text-sm">
        Ninguna sugerencia coincide con el filtro.{" "}
        <Link href="/" className="underline">
          Quitar el filtro
        </Link>
      </p>
    ) : (
      <div className="grid justify-items-start gap-3 rounded-lg border p-6">
        <p className="text-sm">Aún no hay sugerencias. La primera la escribes tú.</p>
        <Button nativeButton={false} render={<Link href="/nueva" />}>
          Escribir una sugerencia
        </Button>
      </div>
    );
  }

  return (
    <ul className="grid gap-3">
      {sugerencias.map((s) => (
        <li key={s.id}>
          <Card>
            <CardHeader>
              <CardTitle>
                <Link href={`/sugerencias/${s.id}`} className="hover:underline">
                  {s.titulo}
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap gap-1">
                {s.etiquetas.map((e) => (
                  <Badge key={e} variant="outline">
                    {e}
                  </Badge>
                ))}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <EstadoSugerencia id={s.id} estado={s.estado} titulo={s.titulo} />
                <BotonVoto id={s.id} votos={s.votos} />
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function ListaEsqueleto() {
  return (
    <div role="status" aria-label="Cargando sugerencias" className="grid gap-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-28 rounded-xl" />
      ))}
    </div>
  );
}
