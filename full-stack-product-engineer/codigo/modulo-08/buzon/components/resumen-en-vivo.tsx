"use client";

import { useQuery } from "@tanstack/react-query";

type Resumen = { total: number; nuevas: number };

async function pedirResumen(signal: AbortSignal): Promise<Resumen> {
  const r = await fetch("/api/resumen", { signal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export function ResumenEnVivo() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["resumen"],
    queryFn: ({ signal }) => pedirResumen(signal),
    refetchInterval: 10_000,
  });

  if (isPending) return <p className="text-sm text-muted-foreground">Calculando…</p>;
  if (isError) return <p className="text-sm text-muted-foreground">Resumen no disponible.</p>;
  return (
    <p className="text-sm text-muted-foreground" data-testid="resumen">
      {data.total} abiertas, {data.nuevas} sin revisar
    </p>
  );
}
