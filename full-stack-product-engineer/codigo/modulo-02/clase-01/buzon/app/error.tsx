"use client";

import { botonSecundario } from "@/components/estilos";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="grid justify-items-start gap-3 rounded-lg border border-red-600 p-6">
      <p className="text-sm">No se han podido cargar los datos.</p>
      <button onClick={() => retry()} className={botonSecundario}>
        Reintentar
      </button>
    </div>
  );
}
