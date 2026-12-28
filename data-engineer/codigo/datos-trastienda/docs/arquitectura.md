# Arquitectura de datos-trastienda

Tres capas. Cada una promete algo y no promete otra cosa.

| Capa | Dónde vive | Qué promete | Qué no promete |
|---|---|---|---|
| bronze | `lake/raw/` (Parquet): `origen/<tabla>/fecha_carga=AAAA-MM-DD/` (foto entera de la base ese día) y, desde el módulo 04, una sola convención `lake/raw/<fuente>/<tabla>/fecha=AAAA-MM-DD/` para las tres fuentes del día: `api/pedidos/`, `ficheros/{pedidos,lineas_pedido,clientes,productos}/` y `operativa/{clientes,productos}/` | Lo que llegó, tal cual, como texto, con `_fichero` y `_cargado_en`. Solo se añade | Tipos, filas únicas ni datos válidos |
| silver | esquema `silver` de `almacen.duckdb`; `lake/silver/pedidos` en Delta | Tipos de verdad, importes en céntimos, una fila por clave y lo rechazado aparte con su motivo | Agregados ni dimensiones |
| gold | `dim_*` y `fct_*` de `almacen.duckdb` | Estrella con el grano declarado y las pruebas en cero | Datos que no estén en silver |

Reglas: nadie consulta bronze para informes; silver se escribe desde bronze y no desde el origen; gold se
reconstruye entero desde silver o desde el origen sin tocar bronze.

Quién escribe cada capa a lo largo del curso: módulo 02 (esta carpeta), 03 (Spark sobre `lake/silver`),
04 (Airflow hacia `lake/raw`, partición `fecha=` sobrescrita cada día), 05 (dbt sobre `almacen.duckdb`), 06 (eventos hacia el almacén PostgreSQL)
y 07 (el lago en un bucket).

## Lo que escribe el módulo 03 (Spark)

| Qué | Dónde | Capa |
|---|---|---|
| El histórico limpio y lo rechazado, con su motivo | `lake/silver/historico` y `lake/silver/historico_rechazos` (Parquet) | silver |
| Las líneas, con `MERGE` de cada día exportado | `lake/silver/lineas` (Delta) | silver |
| Los pedidos de cada día, una sola vez | `lake/silver/pedidos_dia` (Delta, con `lake/checkpoints/pedidos_dia`) | silver |
| Ventas por mes, canal y tienda, un fichero por mes | `lake/gold/ventas_mensuales` (Parquet por mes) | gold |

Los trabajos están en `spark/trabajos/` y se lanzan con `spark-submit` dentro del contenedor `spark-maestro`
(o con `delta.sh` si usan Delta). Lo leído en la interfaz está en `docs/spark-ui.md`.

## Lo que escribe el módulo 05 (dbt)

| Qué | Dónde | Capa |
|---|---|---|
| Vistas `raw.*` sobre `lake/raw/` (las crea la macro `registrar_lago`) | `almacen.duckdb` | bronze visto desde el almacén |
| `stg_*` (tipos, una fila por clave) y `stg_lineas_rechazadas` | `transformacion/models/staging/` | silver |
| `dim_*`, `fct_lineas_pedido` (incremental con contrato) y `mart_ventas_diarias` | `transformacion/models/marts/` | gold |
| `clientes_historial`, el snapshot que alimenta `dim_cliente` | esquema `main_snapshots` | silver con historia |

`dbt build` lo lanza el DAG `transformacion_trastienda` cuando la ingesta emite el asset `lake_raw_trastienda`, y la CI lo ejecuta con un lago de juguete (`transformacion/ci/lago_minimo.py`). Las tablas `dim_*` y `fct_*` sustituyen a las del módulo 02: copia antes `almacen.duckdb` a `almacen_02.duckdb` si quieres compararlas.

## Lo que escribe el módulo 06 (Kafka)

| Qué | Dónde | Capa |
|---|---|---|
| Los eventos de pedidos, con clave `cliente_id` | topic `pedidos` de Kafka (3 particiones), perfil `kafka` en el 47360 | entrada |
| Los eventos cargados de forma idempotente (`ON CONFLICT (evento_id)`) | tabla `eventos_pedido` del almacén PostgreSQL | silver |
| Pedidos por ventana de tiempo de evento, con watermark | `lake/gold/ventas_por_minuto` (Delta) y `lake/checkpoints/ventas_por_minuto` | gold |

`streaming/productor.py`, `consumidor.py` y `mirar.py` se ejecutan en el Mac con el `.venv`; `spark/streaming/` se
lanza dentro de `spark-maestro` con `lanzar.sh` (conector de Kafka, Delta y `spark.sql.shuffle.partitions` en 4).

## Lo que escribe el módulo 07 (la nube)

| Qué | Dónde | Capa |
|---|---|---|
| El lago entero, subido sin repetir lo ya subido | Bucket `trastienda-lago`, prefijo `lake/` (SeaweedFS en el 47370) | Todas |
| Los marts como Parquet particionado por año y mes | `lake/gold/mart_ventas_diarias` y `lake/gold/fct_lineas_pedido` | gold |
| La tabla `gold.ventas_diarias` en Iceberg, con catálogo SQL | `s3://trastienda-lago/warehouse/gold/ventas_diarias`; el catálogo, en `iceberg_catalogo.db` | gold |
| Dos identidades: ingeniería administra y analistas solo lee gold | `compose.yaml`, perfil `objetos` | Permisos |
| Bucket y datasets como código, con `terraform test` | `infra/`, `infra/snowflake/` e `infra/databricks/` | Infraestructura |

`ingesta/objetos.py` sube, `ingesta/exportar_gold.py` escribe los marts, `ingesta/iceberg_gold.py` y `ingesta/iceberg_duckdb.py` escriben y leen Iceberg, `ingesta/coste_s3.py` mide bytes y `ingesta/gobierno.py` prueba los permisos. La traducción a cada nube y el coste, en `docs/nube.md`; el pipeline explicado a negocio, en `docs/negocio.md`.

Reglas: gold se vuelve a escribir entero desde el almacén y no toca bronze; analistas lee gold y nada más; el email no pasa de bronze.
