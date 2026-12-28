import { Suspense } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { contextoActual } from "@/lib/dal";
import { gestionarSuscripcion } from "@/lib/acciones-pagos";
import { suscripcionActual } from "@/lib/suscripcion";
import { clienteStripe } from "@/lib/stripe/cliente";
import { sincronizarTrasCheckout } from "@/lib/stripe/exito";
import { sincronizadorDeProduccion } from "@/lib/stripe/produccion";
import { clienteAdmin } from "@/lib/supabase/admin";
import { tieneAcceso } from "@/shared/plan";

type Busqueda = Promise<Record<string, string | string[] | undefined>>;

const formatoFecha = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" });

async function Contenido({ busqueda }: { busqueda: Busqueda }) {
  const { session_id: sessionId } = await busqueda;
  const contexto = await contextoActual();
  // Si el usuario vuelve de pagar, se adelanta el webhook; si cerró la pestaña, el webhook llega igual.
  if (typeof sessionId === "string") {
    await sincronizarTrasCheckout(
      { stripe: clienteStripe(), admin: clienteAdmin(), sincronizar: sincronizadorDeProduccion() },
      contexto.equipoId,
      sessionId,
    );
  }
  const suscripcion = await suscripcionActual();
  const acceso = tieneAcceso(suscripcion, new Date());

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Plan del equipo</h1>
      <p data-testid="estado">
        {suscripcion.estado === "gratuito" && "Plan gratuito."}
        {suscripcion.estado === "pro" && `Plan Pro. Se renueva el ${formatoFecha.format(suscripcion.renuevaEl)}.`}
        {suscripcion.estado === "cancelado" && `Cancelado. Termina el ${formatoFecha.format(suscripcion.terminaEl)}.`}
        {suscripcion.estado === "impagado" && `Cobro fallido desde el ${formatoFecha.format(suscripcion.desde)}.`}
      </p>
      {suscripcion.estado === "impagado" && (
        <Alert>
          <AlertTitle>El último cobro falló</AlertTitle>
          <AlertDescription>Cambia la tarjeta en «Gestionar suscripción» para no perder el plan.</AlertDescription>
        </Alert>
      )}
      <p className="text-sm">{acceso ? "El equipo tiene acceso a lo de pago." : "El equipo no tiene acceso a lo de pago."}</p>
      {contexto.rol === "admin" && suscripcion.estado !== "gratuito" && (
        <form action={gestionarSuscripcion}>
          <Button type="submit" variant="outline">
            Gestionar suscripción
          </Button>
        </form>
      )}
    </div>
  );
}

export default function Cuenta({ searchParams }: { searchParams: Busqueda }) {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Contenido busqueda={searchParams} />
    </Suspense>
  );
}
