import { Suspense } from "react";
import { FormularioEquipo } from "@/components/formularios-sesion";
import { verificarSesion } from "@/lib/dal";

async function Contenido() {
  await verificarSesion();
  return (
    <div className="grid max-w-sm gap-4">
      <h1 className="text-xl font-semibold">Crea tu equipo</h1>
      <p className="text-sm">Tu cuenta aún no pertenece a ningún equipo. Quien lo crea es su admin.</p>
      <FormularioEquipo />
    </div>
  );
}

export default function NuevoEquipo() {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
