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

1. Baja `qwen2.5-3b-instruct-q4_k_m.gguf` de `Qwen/Qwen2.5-3B-Instruct-GGUF`, en Hugging Face. Lee antes su licencia: es solo para investigación, no para una empresa.
2. Comprueba que es el mismo fichero. Su huella SHA-256 está al final de esta página.
3. Arranca el servidor en otra ventana:

```bash
uvx --from "llama-cpp-python[server]==0.3.38" python -m llama_cpp.server \
  --model qwen2.5-3b-instruct-q4_k_m.gguf \
  --n_ctx 4096 --port 8081 --chat_format chatml
```

Si usas otro servidor compatible, ponlo en las variables `PUENTE_LLM` y `PUENTE_MODELO`.

**La carpeta `guardadas/` no está en este repositorio.** Las clases la citan: son las respuestas que dio el modelo al escribir el curso. La licencia de ese modelo solo deja investigar y evaluar, así que no se reparten aquí. Para tener las tuyas, arranca el modelo y ejecuta, en este orden, `asistente`, `cartas`, `ataques`, `agente` y `juez`. Quedan en `salida/`.

Con otro ordenador pueden cambiar algunas respuestas, aunque la temperatura sea 0.

## Las carpetas

- `papeles/`: el expediente de Puente, con ocho huecos a propósito.
- `solucion/`: una forma de cerrarlos y el informe en inglés. Míralo después de intentarlo.
- `llm/`: la guía, las instrucciones, las preguntas del examen y las ochenta notas de referencia. Las puso Claude, un modelo más grande, leyendo cada respuesta con la guía delante. **Ninguna persona las ha revisado**: corrígelas tú antes de fiarte.
- `src/puente/`: los programas. `tests/`: lo que no puede romperse.

## Límites

Los costes, los mínimos y la empresa son inventados. Las normas están explicadas a 27 de diciembre de 2026 y esto no es asesoría legal. Los ataques son contra tu propio ordenador: no los lances contra un sistema de otra persona sin permiso escrito.

SHA-256 del modelo: `626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d`
