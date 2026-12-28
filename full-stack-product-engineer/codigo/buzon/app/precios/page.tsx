import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { BotonContratar } from "@/components/boton-contratar";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { buscarContexto } from "@/lib/dal";
import { log } from "@/lib/log";
import { varianteDePreciosDeLaPeticion } from "@/lib/experimentos/produccion";
import { suscribirse } from "@/lib/acciones-pagos";
import { precioDelCatalogo } from "@/lib/stripe/catalogo";
import { suscripcionActual } from "@/lib/suscripcion";
import { formatearEuros } from "@/shared/dinero";
import { puedeContratar } from "@/shared/plan";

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
    log("error", "precio_stripe_no_disponible", { motivo: error instanceof Error ? error.message : "error desconocido" });
    return "El precio se muestra en el pago";
  }
}

async function PlanPro() {
  const [precio, contexto, variante] = await Promise.all([textoDelPrecio(), buscarContexto(), varianteDePreciosDeLaPeticion()]);
  // Con una suscripción viva no se pinta el botón: su clic emitiría `checkout_started` y la acción
  // mandaría a /cuenta sin abrir ningún pago. La acción lo sigue comprobando (dos pestañas).
  const contrata = contexto?.rol === "admin" && puedeContratar(await suscripcionActual(), new Date());
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pro</CardTitle>
        <CardDescription>{precio}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        {variante === "test" ? "Cada sugerencia nueva se clasifica sola con IA y llega ya ordenada." : "Más miembros y la clasificación con IA."}
      </CardContent>
      <CardFooter>
        {contrata ? (
          <BotonContratar accion={suscribirse} />
        ) : contexto?.rol === "admin" ? (
          <Link href="/cuenta" className="text-sm underline">
            El equipo ya tiene una suscripción: se gestiona en la cuenta
          </Link>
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
