# Buzón de sugerencias

SaaS para equipos: los usuarios de un producto dejan sugerencias, el equipo las vota, las clasifica y las marca como planificadas o descartadas. El plan Pro añade miembros y la clasificación con IA.

## Arrancar

```bash
npm ci
cp .env.example .env.local        # y cambia los valores
npx supabase start                # pila local con Docker
npm run dev
```

`npm run typecheck`, `npm run lint`, `npm test` (sin base) y, con la pila en marcha, `npm run test:rls`, `npm run test:api`, `npm run test:pagos`, `npm run test:analitica` y `npx supabase test db`.

## Pagos

El plan Pro se cobra con Stripe (API `2026-11-18.endive`, paquete `stripe` 23.2.0, versión exacta). Se entrega en sandbox.

- `app/precios`: dos planes. «Contratar Pro» es una Server Action que solo ejecuta el admin del equipo; el `price_…` sale de `STRIPE_PRICE_PRO`, nunca del formulario.
- `app/api/webhooks/stripe/route.ts`: la única ruta del webhook. Verifica la firma sobre los bytes, sincroniza y responde 200.
- `tieneAcceso` (`shared/plan.ts`) es lo único que decide si un equipo tiene lo de pago.
- `lib/inngest/reconciliar.ts`: cada noche vuelve a preguntar a Stripe por cada equipo. La dispara el evento `stripe/reconciliacion.pedida`, que publica el cron de Vercel (`app/api/cron/reconciliar`).

### Eventos que escucha el webhook, y por qué

| Evento | Por qué |
|---|---|
| `checkout.session.completed` | El primer pago terminó: adelanta el estado. |
| `customer.subscription.created`, `.updated`, `.deleted` | Altas, renovaciones, cambios de plan y cancelaciones, también las del portal. |
| `customer.subscription.paused`, `.resumed` | Quitan y devuelven el acceso. |
| `invoice.paid`, `invoice.payment_failed` | Un cobro que sale o que falla. |
| `invoice.payment_action_required` | Una renovación que pide autenticar al cliente. |

Cualquier otro tipo se acepta con un 200 y se ignora. Un evento de un cliente que no es de ningún equipo no se anota.

### Antes de producción

Productos, precio, portal y endpoint del webhook se crean de nuevo en producción: cada uno trae su `price_…` y su `whsec_…`. Las claves de pruebas no valen. Lista completa en la clase 05 del módulo 06.

## Despliegue

Cómo se despliega y se opera en Vercel (entornos, variables, dominio, cron, CI, Sentry, rollback y coste): `DESPLIEGUE.md`.

## Analítica (módulo 08)

- Plan de eventos tipado: `lib/analitica/plan.ts`. Eventos del navegador: `lib/analitica/cliente.ts`; del servidor: `lib/analitica/servidor.ts`.
- PostHog sin cuenta: `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` vacío apaga todo. Para probar, `node scripts/posthog-simulado.ts 8099` y `POSTHOG_HOST=http://host.docker.internal:8099`.
- Consultas de producto sobre la base local: `db/consultas/` (`datos-de-demo.sql` siembra equipos «Demo»; `borrar-demo.sql` los quita).
- Pruebas que necesitan la pila de Supabase y `.env.local`: `npm run test:analitica`.
