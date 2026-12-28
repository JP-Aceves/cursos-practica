import { repositorio } from "@/lib/repositorio-actual";

export async function GET() {
  try {
    return Response.json(await repositorio.resumen());
  } catch {
    return Response.json({ error: "No disponible" }, { status: 503 });
  }
}
