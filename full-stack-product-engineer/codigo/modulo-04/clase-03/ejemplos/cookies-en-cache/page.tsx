// Ejemplo que falla: `cookies()` dentro de una función con "use cache".
import { Suspense } from "react";
import { cookies } from "next/headers";
import { cacheLife } from "next/cache";

async function nombresDeLasCookies() {
  "use cache";
  cacheLife("minutes");
  return (await cookies()).getAll().map((c) => c.name);
}

async function Dentro() {
  return <p>{JSON.stringify(await nombresDeLasCookies())}</p>;
}

export default function Pagina() {
  return (
    <Suspense fallback={<p>…</p>}>
      <Dentro />
    </Suspense>
  );
}
