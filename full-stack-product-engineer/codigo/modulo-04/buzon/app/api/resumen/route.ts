import { buscarContexto, leerSesion } from "@/lib/dal";
import { resumenDelEquipo } from "@/lib/resumen-equipo";

// Un Route Handler es tan público como una acción: 401 sin sesión, 403 sin equipo.
export async function GET() {
  if (!(await leerSesion())) return Response.json({ error: "Sin sesión" }, { status: 401 });
  if (!(await buscarContexto())) return Response.json({ error: "Sin equipo" }, { status: 403 });
  try {
    return Response.json(await resumenDelEquipo());
  } catch {
    return Response.json({ error: "No disponible" }, { status: 503 });
  }
}
