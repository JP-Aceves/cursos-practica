# Cumbre

La práctica del curso «Analista de Business Intelligence». Cumbre es una cadena de tiendas de montaña **inventada**: todos los datos
salen de `generar.py`, con una semilla fija, y a ti te dan las mismas cifras que en los apuntes.

## Ponerla en marcha

Necesitas Docker y [uv](https://docs.astral.sh/uv/). Unos 3 GB de disco.

```bash
uv sync
uv run python generar.py                 # crea los CSV en datos/
docker compose up -d                     # PostgreSQL en el 5433 y Metabase en el 3000
alias pq='docker compose exec -T db psql -U cumbre -d cumbre'
pq -q < sql/01_tablas.sql                # esquema origen, con los datos
pq -q < sql/03_estrella.sql              # esquema bi, la estrella
uv run pytest                            # siete pruebas: mismas cifras que en los apuntes
uv run python montar_metabase.py         # cuadro, métrica y permisos
```

Metabase queda en http://localhost:3000, con `analista@cumbre.example` y `Cumbre-2026-local`. Son claves de práctica: no las uses fuera.

## Qué hay

| Carpeta o fichero | Qué es | Módulo |
|---|---|---|
| `consultas/` | Las consultas de cada clase. `pq < consultas/arbol.sql` | Todos |
| `sql/` | Tablas, estrella, usuario de lectura, y los ficheros que rompen y arreglan un día | 01, 03, 06 |
| `metricas/` | La capa semántica con MetricFlow | 03 |
| `montar_metabase.py`, `uso.py` | El cuadro por la API y cuánto se abre cada uno | 05, 06 |
| `power-bi/medidas.dax` | Las medidas. No se han ejecutado: compáralas con `consultas/como_dax.sql` | 05 |
| `ia/` | Doce preguntas a un modelo local, con y sin definiciones | 06 |

## Las dos partes que van aparte

`metricas/` usa Python 3.13 en su propio entorno, porque sus piezas no admiten todavía el 3.14:

```bash
cd metricas && uv venv --python 3.13 && uv pip install "dbt-metricflow[dbt-postgres]"
export DBT_PROFILES_DIR=. && uv run --no-project dbt build
uv run --no-project mf query --metrics ventas_brutas --group-by metric_time__month
```

`ia/preguntar.py` descarga unos 8 GB y necesita 12 GB de memoria. Antes, `pq -q < sql/04_lector.sql` crea el usuario que solo lee:

```bash
uv run --with torch --with transformers python ia/preguntar.py
```

## Empezar de cero

`docker compose down -v` borra la base y Metabase. Los CSV se rehacen con `generar.py`.
