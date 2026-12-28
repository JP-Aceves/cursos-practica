import { Suspense } from "react";
import { EstadoSugerencia, NumeroDePagina } from "@/shared/sugerencias";
import { Filtros } from "@/components/filtros";
import { ListaEsqueleto, ListaSugerencias } from "@/components/lista-sugerencias";
import { ResumenEnVivo } from "@/components/resumen-en-vivo";

type Busqueda = Promise<Record<string, string | string[] | undefined>>;

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const { estado, q, pagina } = await busqueda;
  const e = EstadoSugerencia.options.find((x) => x === estado) ?? "todas";
  const texto = typeof q === "string" ? q : "";
  return (
    <>
      <Filtros estado={e} q={texto} />
      <Suspense fallback={<ListaEsqueleto />}>
        <ListaSugerencias filtro={{ estado: e, q: texto, archivadas: false, pagina: NumeroDePagina.parse(pagina) }} />
      </Suspense>
    </>
  );
}

export default function Inicio({ searchParams }: { searchParams: Busqueda }) {
  return (
    <div className="grid gap-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold">Sugerencias</h1>
        <ResumenEnVivo />
      </div>
      <Suspense fallback={<ListaEsqueleto />}>
        <Contenido busqueda={searchParams} />
      </Suspense>
    </div>
  );
}
