import { Suspense } from "react";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { buscarContexto } from "@/lib/dal";
import { suscribirse } from "@/lib/acciones-pagos";
import { precioDelCatalogo } from "@/lib/stripe/catalogo";
import { formatearEuros } from "@/shared/dinero";

// El precio que se enseña es el del `price_…` que cobra Checkout: una sola fuente, Stripe.
async function textoDelPrecio() {
  // Fuera del `try`: durante el prerender `connection()` rechaza a propósito y ese rechazo no se captura.
  await connection();
  try {
    const precio = await precioDelCatalogo();
    return `${formatearEuros(precio.importe)} al ${precio.intervalo === "year" ? "año" : "mes"}`;
  } catch (error) {
    // Si Stripe no responde, la página sigue: el precio exacto lo enseña Checkout antes de cobrar.
    // Solo el mensaje: el objeto de error del SDK arrastra cabeceras y el cuerpo de la respuesta.
    console.error("No se pudo leer el precio de Stripe:", error instanceof Error ? error.message : "error desconocido");
    return "El precio se muestra en el pago";
  }
}

async function PlanPro() {
  const [precio, contexto] = await Promise.all([textoDelPrecio(), buscarContexto()]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pro</CardTitle>
        <CardDescription>{precio}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">Más miembros y la clasificación con IA.</CardContent>
      <CardFooter>
        {contexto?.rol === "admin" ? (
          <form action={suscribirse}>
            <input type="hidden" name="plan" value="pro" />
            <Button type="submit">Contratar Pro</Button>
          </form>
        ) : (
          <p className="text-sm">Lo contrata el admin del equipo.</p>
        )}
      </CardFooter>
    </Card>
  );
}

export default function Precios() {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Planes</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gratuito</CardTitle>
            <CardDescription>0 € al mes</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">Votar y ver las sugerencias del equipo.</CardContent>
        </Card>
        <Suspense fallback={<p>Cargando el precio…</p>}>
          <PlanPro />
        </Suspense>
      </div>
    </div>
  );
}
