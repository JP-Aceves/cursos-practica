# Acortador de URLs: documento de diseño

## 1. Casos de uso y supuestos
- Crear un enlace corto (`POST /enlaces`) y redirigir (`GET /u/:codigo`).
- Supuestos: 10 millones de enlaces nuevos al mes, 100 lecturas por enlace, 500 bytes por enlace, 5 años.
- Cuentas (`estimaciones/estimar.ts`): 3,9 escrituras por segundo, 386 lecturas por segundo, pico de unas 1.157, 300 GB.
- Fuera de alcance: cuentas de usuario, estadísticas en tiempo real, enlaces personalizados.

## 2. Diseño de alto nivel
cliente -> nginx -> 3 réplicas sin estado -> Redis (caché de redirecciones y cubo) -> PostgreSQL.
Los clics se anotan en una cola (BullMQ) y un worker los cuenta.

## 3. Componentes centrales
- Código: 7 caracteres en base 62 a partir de un identificador de secuencia.
- Redirección: cache-aside con TTL de una hora; un código que no existe se guarda 60 s para no golpear la base.
- Límite: token bucket por IP en Redis, de 20 fichas y 5 por segundo; primero en modo «solo registrar».

## 4. Escalar y compromisos
| Decisión | Qué ganamos | Qué perdemos |
|---|---|---|
| Caché con TTL | La base no ve las lecturas | Un enlace borrado sigue redirigiendo hasta una hora |
| Cola para los clics | La redirección no espera | El contador va unos segundos por detrás |
| Réplicas de lectura, no sharding | Poca complejidad | Un solo escritor |
| Monolito modular | Un despliegue | Todo escala junto |

## 5. SLO propuesto
Redirecciones: el 99,5 % de las peticiones, sin 5xx y en menos de 250 ms, medidas en una ventana de 28 días y desde el balanceador.
