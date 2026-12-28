# Cierzo

Práctica del curso «Machine Learning Engineer». Cierzo es una empresa de paquetería inventada y todos los datos los genera este repositorio: no hay ningún dato real.

Tres problemas: saber qué envíos van a llegar tarde (tabla), en qué estado está una caja (foto) y qué pide un mensaje (texto). Uno de ellos acaba en un servicio con su puerta, sus pruebas y su vigilancia.

## Ponerlo en marcha

Hace falta [uv](https://docs.astral.sh/uv/), unos 6 GB de disco y 8 GB de memoria. No hace falta tarjeta gráfica. La primera vez descarga modelos de Hugging Face.

```bash
uv sync --locked
uv run bash desde_cero.sh      # datos, modelos, pruebas y servicio en http://localhost:8000/docs
```

## Qué hay

| Módulo | Ficheros |
|---|---|
| Datos | `generar_envios.py`, `generar_fotos.py`, `generar_mensajes.py`, `base.py` |
| 01 · Del cálculo al gradiente | `bajar.py`, `grafo.py` |
| 02 · Entrenar una red | `red.py`, `fallos.py`, `generalizar.py`, `repetir.py`, `velocidad.py` |
| 03 · Visión | `fotos.py`, `transferir.py`, `detectar.py`, `exportar.py` |
| 04 · Texto y Transformers | `trocear.py`, `atencion.py`, `ajustar_texto.py`, `buscar.py`, `lora.py` |
| 05 · En producción | `api.py`, `carga.py`, `publicar.py`, `vigilar.py`, `turnos.py`, `servicio/` |
| 06 · Proyecto | `desde_cero.sh`, `defender.py` |

Cada fichero se lanza solo: `uv run python red.py`. Los que más tardan, en cuatro núcleos, son `lora.py` (unos nueve minutos más las mediciones), `transferir.py` y `ajustar_texto.py` (cuatro minutos).

## Orden que importa

1. Los tres `generar_*.py`, antes que nada.
2. `transferir.py` y luego `exportar.py`, antes de `publicar.py`: es `publicar.py` quien copia la red de fotos a la carpeta del servicio, y solo lo hace cuando entra un candidato.
3. `velocidad.py` y todo el módulo 03 necesitan las fotos.

## Pruebas y contenedor

```bash
uv run pytest -q
uv run ruff check .
docker build -f servicio/Dockerfile -t cierzo .
docker run --rm -p 8000:8000 cierzo
```

## Limitaciones

- Los datos son inventados y más limpios que los de verdad.
- Los tiempos del curso son de una máquina de cuatro núcleos con instrucciones de 16 bits. En la tuya cambiarán.
- Las cifras pueden bailar en el último decimal con otra versión de PyTorch o de scikit-learn.
- `publicar.py` guarda los modelos con skops. No abras ficheros que no hayas creado tú sin mirar antes sus tipos.
