# datos-trastienda en la nube. Qué es cada pieza en BigQuery, Snowflake, Databricks y AWS

Las páginas de las plataformas se leyeron el 23 nov 2026 y cambian: los precios se enlazan, no se copian. **Nada de esto se ejecutó en una nube**: no hay cuentas. Lo que sí se ejecutó, en local, está en la columna «Local».

## Traducción pieza a pieza

| Pieza | Local (lo que hace el repositorio) | Google Cloud | Snowflake | Databricks | AWS |
|---|---|---|---|---|---|
| Lago de ficheros | SeaweedFS, bucket `trastienda-lago` | Cloud Storage | Stage sobre un bucket | Un bucket propio con tablas externas | S3 |
| Catálogo | Catálogo SQL de PyIceberg (SQLite) | Datasets de BigQuery | Bases de datos y esquemas | Unity Catalog | Glue Data Catalog |
| Motor SQL | DuckDB | BigQuery, sin servidor | Almacén virtual | Cómputo clásico o sin servidor | Athena |
| Cargar | `ingesta/objetos.py` con `boto3` | `LOAD DATA` o `bq load` | `COPY INTO` | Lakeflow Connect | Glue y eventos de S3 |
| Transformar | dbt v2 con DuckDB | dbt con el adaptador de BigQuery | dbt con el de Snowflake | dbt con el de Databricks | Glue ETL |
| Orquestar | Airflow en Docker | Airflow gestionado | Airflow | Airflow | Step Functions |
| Permisos | Dos identidades de SeaweedFS | IAM y etiquetas de política | Roles y políticas de enmascaramiento | Unity Catalog | Lake Formation |
| Infraestructura | Terraform con `mock_provider` | Proveedor `google` | Proveedor `snowflake` | Proveedor `databricks` | Proveedor `aws` |

La tabla del repositorio, `gold.ventas_diarias`, es Iceberg: la leen DuckDB, Spark, un almacén de la nube o Athena sin copiarla, con tal de que compartan el catálogo.

## Coste estimado

Son **cálculos del curso con supuestos**, no mediciones en una nube. La consulta de referencia es la de dos columnas sobre el Parquet: 680,5 KiB en este Mac (`python -m ingesta.coste_s3`).

| Plataforma | Supuesto | Estimación |
|---|---|---|
| BigQuery bajo demanda | 6,25 USD por TiB; mínimo de 10 MB por tabla y consulta; el primer TiB mensual es gratis | 0,00006 USD por consulta; 1.000 consultas al mes, 0,06 USD, dentro del TiB gratis: 0 USD |
| Athena | 5 USD por TB leído (el ejemplo de su página de precios) | 1.000 consultas al mes leen 0,7 GB: 0,0035 USD |
| Snowflake | Almacén Small, 2 créditos por hora; 10 minutos de cómputo al día; 2 USD por crédito (el supuesto del ejemplo de Snowflake, no un precio) | 10,3 créditos al mes: unos 21 USD. Con el almacén encendido todo el día serían 1.488 créditos |
| Databricks | La lista de precios por SKU no estaba en la página leída | No se estima |
| Almacenamiento | El lago pesa 19,5 MiB; BigQuery da 10 GiB gratis al mes. Los precios de S3 y Cloud Storage no se leyeron | No se estima, salvo en BigQuery: 0 USD |

Lo que sale: con un dato tan pequeño, el coste lo decide el modelo de precio y no el volumen. El almacén de Snowflake es lo más caro del cuadro porque se paga por tiempo encendido, aunque casi no lea; los almacenes por bytes cobran céntimos. El mismo cálculo con 1 TiB de CSV en BigQuery serían 6,25 USD por consulta, y con Parquet leyendo dos columnas, unos 0,13 USD (proporción medida de 47 a 1).

## Lo que no se probó

- Ninguna carga real en BigQuery, Snowflake, Databricks o AWS.
- El sandbox de BigQuery no admite DML: `MERGE`, los incrementales y los snapshots de dbt no funcionan allí, aunque sí en local con DuckDB.
- Los precios de Databricks y de almacenamiento no se estimaron.

## Fuentes

Páginas de precios y de documentación de Google Cloud, Snowflake, Databricks y AWS, leídas el 23 nov 2026; la lista con sus enlaces está en las referencias de las clases 01 a 04 del módulo 07 del curso.
