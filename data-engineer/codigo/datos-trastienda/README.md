# datos-trastienda

El pipeline de datos de Trastienda, de la base operativa a las ventas diarias en la nube, en un solo repositorio. Se construye por módulos, cada uno en su rama y su pull request.

## Piezas

| Carpeta | Qué hay |
|---|---|
| `ingesta/` | Carga desde la API, los ficheros y la base; volcado del origen; el lago en un bucket; Iceberg |
| `sql/`, `modelo/` | SQL de carga y analítica; el modelo en estrella |
| `spark/`, `airflow/` | Jobs de Spark (`spark/trabajos/`) y ventanas por tiempo de evento (`spark/streaming/`); el DAG de ingesta y el de transformación |
| `streaming/` | Productor, lector y consumidor idempotente de Kafka (topic `pedidos`) |
| `transformacion/` | El proyecto de dbt (v2, con DuckDB) |
| `infra/` | Terraform: bucket y datasets, con `terraform test` y sin cuenta |
| `docs/` | `arquitectura.md`, `spark-ui.md`, `nube.md` y `negocio.md` |
| `tests/` | pytest; la CI está en `.github/workflows/ci.yml` |

## Arrancar

```text
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
set -a; . ./.env.example; set +a
docker compose --profile objetos up -d --wait       # S3 local en el 47370
docker compose --profile almacen up -d --wait       # PostgreSQL en el 47310
```

Cada pila grande va con su perfil (`spark`, `airflow` o `kafka`, este último en el 47360) y de una en una. `docker compose down -v` borra todo. Los valores de `.env.example` son de prueba y ninguno es real.

## Probar

```text
.venv/bin/pip install ruff==0.17.6 sqlfluff==4.5.0     # como la CI
.venv/bin/ruff check . && .venv/bin/sqlfluff lint sql
.venv/bin/python -m pytest -q tests
docker run --rm -v "$PWD/infra":/infra -w /infra hashicorp/terraform:1.17.2 test
```

## Reglas del repositorio

Una rama y una pull request por cambio. Toda carga se ejecuta dos veces y debe dejar el mismo recuento. Dinero en céntimos. Ninguna clave en el código. Si un asistente de IA ayudó, la pull request dice qué se pidió, qué se cambió y qué se descartó.
