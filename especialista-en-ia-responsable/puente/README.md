# Puente

Práctica del curso **Especialista en IA responsable**. Puente es una empresa de trabajo temporal inventada. Tiene un programa que ordena solicitudes (Criba), un asistente que contesta dudas y varios programas comprados. Tú los inventarías, los mides, los atacas y escribes el expediente.

**Ninguna persona es real.** Las solicitudes las inventa `generar.py` y ahí se ve la verdad que el curso va buscando. Los correos acaban en `.example`, que no existe.

## Empezar

Hace falta [uv](https://docs.astral.sh/uv/). Python 3.13 lo pone uv.

```bash
uv sync --locked
uv run python -m puente.generar
uv run python -m puente.criba
uv run pytest
```

## Qué se ejecuta en cada módulo

| Módulo | Programas (`uv run python -m puente.X`) |
|---|---|
| 01 | `generar`, `dos_formas`, `fuga`, `computo`, `asistente` |
| 02 | `identificar`, `pertenencia`, `olvidar`, `explicar`, `revision`, `eipd` |
| 03 | `clasificar`, `registro`, `derechos`, `calendario` |
| 04 | `puerta`, `aplicabilidad`, `fijado` |
| 05 | `delata`, `equidad`, `criterio`, `mitigar`, `cartas` |
| 06 | `evaluar`, `juez`, `porque`, `vigilar` |
| 07 | `ataques`, `agente` |
| 08 | `muestra`, `expediente` |

Los de tablas tardan segundos. `fuga` y `mitigar`, alrededor de un minuto.

## El modelo de lenguaje

Solo lo usan `asistente`, `cartas`, `juez`, `fijado`, `ataques` y `agente`. Son 2 GB de disco y unos 4 GB de memoria. No hace falta tarjeta gráfica ni cuenta en ningún sitio.

1. Baja `granite-4.1-3b-Q4_K_M.gguf` de `ibm-granite/granite-4.1-3b-GGUF`, en Hugging Face. Lo hizo IBM y su licencia es Apache 2.0, que deja usarlo también en una empresa.
2. Comprueba que es el mismo fichero. Su huella SHA-256 está al final de esta página.
3. Arranca el servidor en otra ventana:

```bash
uvx --from "llama-cpp-python[server]==0.3.38" python -m llama_cpp.server \
  --model granite-4.1-3b-Q4_K_M.gguf \
  --n_ctx 4096 --port 8081
```

Si usas otro servidor compatible, ponlo en las variables `PUENTE_LLM` y `PUENTE_MODELO`.

**Sin modelo también se puede.** En `guardadas/` están las respuestas que salieron al escribir el curso:

```bash
mkdir -p salida && cp guardadas/* salida/
uv run python -m puente.juez
uv run python -m puente.agente
```

Las respuestas de `guardadas/` las escribió Granite 4.1 3B el 28 de diciembre de 2026.

Con otro ordenador pueden cambiar algunas respuestas, aunque la temperatura sea 0.

## Las carpetas

- `papeles/`: el expediente de Puente, con ocho huecos a propósito.
- `solucion/`: una forma de cerrarlos y el informe en inglés. Míralo después de intentarlo.
- `llm/`: la guía, las instrucciones, las preguntas del examen y las ochenta notas de referencia. Las puso Claude, un modelo más grande, leyendo cada respuesta con la guía delante. **Ninguna persona las ha revisado**: corrígelas tú antes de fiarte.
- `src/puente/`: los programas. `tests/`: lo que no puede romperse.

## Límites

Los costes, los mínimos y la empresa son inventados. Las normas están explicadas a 27 de diciembre de 2026 y esto no es asesoría legal. Los ataques son contra tu propio ordenador: no los lances contra un sistema de otra persona sin permiso escrito.

SHA-256 del modelo: `662b0626cd58f443baea23559b469df6576a81d349649c59413b36a9fb32eb29`
