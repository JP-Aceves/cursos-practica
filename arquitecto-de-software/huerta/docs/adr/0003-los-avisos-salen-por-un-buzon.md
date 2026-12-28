# 0003 · Los avisos salen por un buzón de salida

- Estado: aceptada
- Fecha: 2026-11-02
- Decide: el equipo de Pedidos

## Contexto

Al cerrar una cesta hay que guardarla y avisar a Cobros. En la prueba, guardar y luego avisar perdió 22 avisos de 1.000 con un proceso que se moría una de cada 50 veces.

## Opciones

1. Guardar y luego avisar. Simple, y pierde avisos.
2. Avisar y luego guardar. Cobra cestas que no existen.
3. Guardar el aviso con la cesta y que otro lo lleve.

## Decisión

La 3, con una tabla `salida`.

## Consecuencias

- Ningún aviso perdido. En la misma prueba, 25 repetidos.
- Quien recibe tiene que aguantar repetidos: tabla `entrada`.
- Hay que vigilar la antigüedad del aviso más viejo sin enviar.
