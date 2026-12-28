"use client";

import { useOptimistic, useState, useTransition } from "react";
import { votar } from "@/lib/acciones";
import { botonSecundario } from "@/components/estilos";

export function BotonVoto({ id, votos }: { id: string; votos: number }) {
  const [mostrados, sumar] = useOptimistic(votos, (actual, delta: number) => actual + delta);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  function alPulsar() {
    setError(null);
    empezar(async () => {
      sumar(1);
      const r = await votar(id);
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button onClick={alPulsar} disabled={pendiente} aria-busy={pendiente} className={botonSecundario}>
        Votar · <span data-testid="votos">{mostrados}</span>
      </button>
      <p role="alert" className="min-h-4 text-xs text-red-600">
        {error}
      </p>
    </div>
  );
}
