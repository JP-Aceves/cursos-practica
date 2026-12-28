# 0001 · Un solo programa, con paredes

- Estado: aceptada
- Fecha: 2026-09-14
- Decide: el equipo de Pedidos, con Nora

## Contexto

Somos 14 personas en tres equipos. El pico son 35 cambios por segundo, el jueves de siete a ocho. Pedidos, Almacén y Reparto cambian juntos casi cada semana.

## Opciones

1. Un programa sin divisiones. Rápido hoy; en un año nadie sabe qué toca qué.
2. Un programa con módulos y una prueba que vigila las paredes.
3. Un servicio por módulo. Cada uno con su base, su despliegue y su guardia.

## Decisión

La 2. Un programa, cuatro módulos y `FronterasTest` en cada cambio.

## Consecuencias

- Un solo despliegue y una sola transacción entre módulos.
- Un fallo grave en Reparto se lleva también Pedidos.
- Se revisa si un equipo espera a otro para publicar más de dos veces al mes.
