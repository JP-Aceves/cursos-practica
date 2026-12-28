// Ejemplo que funciona: "use cache: private" puede leer las cookies de quien pide.
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { crearClienteServidor } from "@/lib/supabase/servidor";

async function equiposDeQuienPide() {
  "use cache: private";
  cacheLife({ stale: 60 });
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("teams").select("nombre");
  return data?.map((t) => t.nombre) ?? [];
}

async function Dentro() {
  return <p data-testid="equipos">{JSON.stringify(await equiposDeQuienPide())}</p>;
}

export default function Pagina() {
  return (
    <Suspense fallback={<p>…</p>}>
      <Dentro />
    </Suspense>
  );
}
