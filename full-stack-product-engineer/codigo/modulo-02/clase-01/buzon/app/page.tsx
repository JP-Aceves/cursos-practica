import { Suspense } from "react";
import { ListaSugerencias } from "@/components/lista-sugerencias";

export default function Inicio() {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Sugerencias</h1>
      <Suspense fallback={<p>Cargando…</p>}>
        <ListaSugerencias />
      </Suspense>
    </div>
  );
}
