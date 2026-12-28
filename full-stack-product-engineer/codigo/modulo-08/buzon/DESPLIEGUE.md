# DESPLIEGUE.md · Buzón de sugerencias

Cómo se despliega y se opera el Buzón. Escrito el 22 nov 2026. Ningún paso de Vercel, GitHub o Sentry de este
documento se ha ejecutado contra una cuenta: salen de la documentación de cada servicio (fecha entre paréntesis) y se
marcan **sin ejecutar**. Lo que sí se ha ejecutado en local lleva «ejecutado».

## 1. Entornos

| Entorno | Se crea con | Variables | Base de datos | Stripe |
|---|---|---|---|---|
| Development | `npm run dev` y `.env.local` | `vercel env pull` o `.env.example` | Pila local de Supabase | Claves `sk_test_` |
| Preview | Un push a una rama que no es `main`, o una pull request | Las del entorno Preview | Un proyecto de Supabase aparte | Claves `sk_test_` |
| Production | Un merge a `main` | Las del entorno Production | El proyecto de producción | `sk_test_` mientras el plan sea Hobby; `sk_live_` solo desde Pro |

Reglas que el código impone (`shared/despliegue.ts`, llamada desde `next.config.ts`): una clave `sk_live_` o `rk_live_`
en Preview o en Development detiene el build, y en Production también lo detienen la falta de `CRON_SECRET`,
`STRIPE_MOCK_URL` definida o una URL local. Ejecutado: nueve pruebas de Vitest y un `next build` con
`VERCEL_ENV=preview` y una clave live, que sale con código 1.

## 2. Variables

| Variable | Development y Preview | Production | Tipo |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | URL de la preview o `localhost` | `https://` y el dominio propio | Config |
| `NEXT_PUBLIC_ENTORNO` | `preview` | `production` | Config |
| `NEXT_PUBLIC_SUPABASE_URL` | Proyecto de pruebas | Proyecto de producción | Config |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Del proyecto de pruebas | Del de producción | Config |
| `SUPABASE_SECRET_KEY` | `sb_secret_` de pruebas | La de producción | Secret |
| `STRIPE_SECRET_KEY` | `sk_test_` o `rk_test_` | De pruebas en Hobby; `rk_live_` (o `sk_live_`) en Pro | Secret |
| `STRIPE_PRICE_PRO` | `price_` del sandbox | `price_` de producción | Config |
| `STRIPE_WEBHOOK_SECRET` | `whsec_` del endpoint de pruebas | `whsec_` del endpoint de producción | Secret |
| `STRIPE_MOCK_URL` | Solo en local, con stripe-mock; nunca en Vercel | Sin definir | Config |
| `FORMULARIOS_WEBHOOK_SECRET` | Del proveedor de pruebas | Del proveedor real | Secret |
| `ANTHROPIC_API_KEY` y `MODELO_IA` | Clave con tope bajo | Clave de producción | Secret y Config |
| `CRON_SECRET` | No hace falta | 16 letras y números como mínimo | Secret |
| `INNGEST_SIGNING_KEY` e `INNGEST_EVENT_KEY` | Las pone la integración de Inngest con Vercel | Las pone la integración | Secret |
| `INNGEST_DEV` | `1` solo en local | Sin definir | Config |
| `NEXT_PUBLIC_SENTRY_DSN` | El del proyecto de Sentry | El mismo | Config |
| `SENTRY_AUTH_TOKEN` | Solo en el build | Solo en el build | Secret |

Un cambio de variable solo vale para los despliegues nuevos: después de cambiarla, se vuelve a desplegar.

## 3. Dominio

1. Añadir `buzon.example` y `www.buzon.example` al proyecto (`vercel domains add`, sin ejecutar).
2. Crear en el proveedor del DNS los registros que da `vercel domains verify`: un A para el raíz y un CNAME para `www`.
3. Redirigir `www` al raíz en los ajustes del proyecto.
4. Comprobar: `dig +short buzon.example`, `dig +short www.buzon.example CNAME` y `vercel certs list`.

`buzon.example` es un nombre de ejemplo: ningún dominio está comprado.

## 4. Cron

`vercel.json` programa `GET /api/cron/reconciliar` a las 3:00 UTC (4:00 en invierno y 5:00 en verano en Madrid). Vercel
envía `Authorization: Bearer <CRON_SECRET>` y la ruta devuelve 401 sin él (ejecutado con `next start`: 401 sin cabecera,
401 con otro secreto y 200 con el bueno). La ruta no reconcilia: publica el evento `stripe/reconciliacion.pedida` con el
id `reconciliacion-<día UTC>`, y la función de Inngest `reconciliar-suscripciones` (`lib/inngest/reconciliar.ts`)
recorre los clientes por lotes, un paso cada uno. La entrega del cron puede perderse o repetirse: un segundo evento del
mismo día lo descarta Inngest por su id, y `sincronizarCliente` es idempotente. Una noche perdida la cubre la siguiente.
En Hobby el cron salta en cualquier minuto de su hora. Inngest Cloud necesita su propia cuenta y sus claves
(`INNGEST_EVENT_KEY` e `INNGEST_SIGNING_KEY`, sin ejecutar).

## 5. Integración continua

`.github/workflows/ci.yml`: `npm ci`, `npm run typecheck`, `npm run lint` y `npm test` con Node 26 en cada pull request
y en cada push a `main`. Las dos acciones van fijadas por SHA con su versión en un comentario. Revisado con actionlint
1.7.12, sin avisos. Requisito para fusionar: el check `calidad` en la regla de la rama `main` (sin ejecutar).

## 6. Errores y logs

- Sentry: `instrumentation.ts` registra el SDK y exporta `onRequestError`; `sentry.server.config.ts` y
  `instrumentation-client.ts` lo inician si hay DSN; `app/global-error.tsx` recoge los errores de render. Ejecutado contra
  un receptor local: un `GET` que lanza una excepción llegó como un evento con `environment: preview` y sin datos de
  usuario.
- Logs: `lib/log.ts` escribe una línea JSON por evento. `error` va a stderr y el resto a stdout, que es lo que Vercel
  usa para decidir el nivel. Cabeceras y claves salen como `[oculto]`.
- Retención de los runtime logs (Vercel, 28 ago 2026): 1 hora en Hobby y 1 día en Pro.

## 7. Rollback

Ensayo descrito (sin ejecutar):

1. Subir a `main` un cambio que rompa la portada y esperar a que el despliegue sea el actual.
2. En el panel, «Instant Rollback», o `vercel rollback <url>`. En Hobby solo se puede volver al despliegue anterior.
3. Comprobar que la portada vuelve sin esperar a un build.
4. Subir el arreglo a `main`. No sale en producción: tras un rollback, Vercel desactiva la asignación automática.
5. Deshacer el rollback: «Manage» en el panel o `vercel promote <url del arreglo>`.

El rollback no revierte datos ni migraciones de Supabase, y no cambia las variables de entorno: el despliegue al que se
vuelve conserva las que tenía.

## 8. Coste en Pro

Precios de las páginas de Vercel del 22 nov 2026, sin impuestos. Cálculo del curso, no una medición.

| Concepto | Dato | Importe |
|---|---|---|
| Plataforma Pro | 20 $ al mes, con un asiento de desarrollador y 20 $ de crédito de uso | 20,00 $ |
| CPU activa (fra1) | 1.000.000 de peticiones × 120 ms = 33,3 h × 0,184 $/h | 6,13 $ |
| Memoria aprovisionada (fra1) | 1.000.000 × 400 ms × 2 GB = 222,2 GB-h × 0,0152 $/GB-h | 3,38 $ |
| Invocaciones | 1 millón × 0,60 $ por millón | 0,60 $ |
| Uso total | Cubierto por el crédito de 20 $ | 10,11 $ |
| Con diez veces más tráfico | 101,11 $ de uso: 20 $ de plataforma y unos 81 $ fuera del crédito | unos 101 $ |

La memoria se cuenta como si cada petición tuviera la instancia para ella: con Fluid compute, varias peticiones comparten
instancia y el importe real es menor. Un asiento de desarrollador más cuesta 20 $ al mes.

Límites: un presupuesto del equipo en Spend Management que pause los despliegues de producción, con avisos al 50, 75 y
100 %, y revisar el tipo de máquina de build el primer día en Pro. El presupuesto no se comprueba de forma continua: puede
saltar minutos después de pasarse.

## 9. Equivalente en AWS

| Pieza de Vercel | AWS con Amplify Hosting | AWS con OpenNext |
|---|---|---|
| Despliegue desde Git | Amplify detecta Next.js (su página habla de Next.js 15) | OpenNext empaqueta; despliega tu infraestructura como código |
| Contenedor propio | ECS con Fargate (módulo 07 de Backend Developer) | ECS con Fargate |
| Cron | Sin contrastar | Sin contrastar |

Cada celda sale de una sola fuente: tómala como punto de partida.

## 10. Lo que falta por hacer con una cuenta

- Importar el repositorio, repartir las variables y comprobar el primer despliegue.
- Comprobar que `updateTag` caduca la entrada en todas las instancias en Vercel (sin probar).
- Ensayar el rollback y deshacerlo.
- Crear la regla de la rama y el presupuesto de gasto.
- Subir los source maps a Sentry con `SENTRY_AUTH_TOKEN`.
