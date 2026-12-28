import Link from "next/link";
import { leerSesion } from "@/lib/dal";
import { salir } from "@/lib/acciones-sesion";
import { Button } from "@/components/ui/button";

// Lee la sesión: es un dato de la petición y va dentro de <Suspense> (lo pone el layout).
export async function Cabecera() {
  const sesion = await leerSesion();
  if (!sesion) {
    return (
      <nav className="flex gap-4 text-sm">
        <Link href="/entrar">Entrar</Link>
        <Link href="/registro">Crear cuenta</Link>
      </nav>
    );
  }
  return (
    <nav className="flex items-center gap-4 text-sm">
      <Link href="/nueva">Nueva</Link>
      <Link href="/nueva-rhf">Nueva (RHF)</Link>
      <Link href="/precios">Planes</Link>
      <Link href="/cuenta">Plan</Link>
      <span data-testid="usuario">{sesion.email}</span>
      <form action={salir}>
        <Button type="submit" variant="outline" size="sm">
          Salir
        </Button>
      </form>
    </nav>
  );
}
