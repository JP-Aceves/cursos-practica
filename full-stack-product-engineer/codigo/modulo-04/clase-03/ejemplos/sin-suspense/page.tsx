// Ejemplo que falla en `next build`: la sesión se lee fuera de <Suspense>.
import { leerSesion } from "@/lib/dal";

export default async function Pagina() {
  const sesion = await leerSesion();
  return <p>{sesion?.email ?? "sin sesión"}</p>;
}
