# Compás

Práctica del curso «MLOps Engineer». Compás es una cadena inventada de catorce gimnasios y todos los datos los genera este repositorio: no hay ningún dato real.

Cada lunes un modelo elige a 200 socios a los que llamar porque quizá se vayan. Lo que importa aquí es lo de alrededor: que se repita, que pase una puerta, que se lance solo, que se sirva sin cortes y que avise cuando deja de acertar.

## Ponerlo en marcha

Hace falta [uv](https://docs.astral.sh/uv/), Docker con 8 GB de memoria y unos 10 GB de disco. Probado en Linux.

```bash
./desde_cero.sh
```

Instala, prueba, levanta el almacén y MLflow, entrena, pasa la puerta, saca la lista, construye el servicio y prueba los avisos. MLflow queda en :5000, la nota en :8002/docs, Prometheus en :9090 y Grafana en :3000. Para borrarlo todo: `docker compose -f compose.yaml -f compose.vigilancia.yaml down -v`.

## Qué hay

| Módulo | Ficheros |
|---|---|
| 01 · Un entrenamiento que se repite | `generar.py`, `esquema.py`, `datos.py`, `preparar.py`, `modelo.py`, `entrenar.py`, `huella.py`, `dvc.yaml`, `params.yaml` |
| 02 · La imagen y las pruebas | `docker/`, `tests/`, `puerta_minima.py`, `Makefile`, `.github/workflows/ci.yml` |
| 03 · MLflow para un equipo | `compose.yaml`, `mlflow/`, `subir.py`, `registro.py`, `puerta.py`, `promocion.py` |
| 04 · Airflow | `airflow.sh`, `dags/`, `traer.py`, `cambios.py`, `lista.py` |
| 05 · Servir en Kubernetes | `api.py`, `carga.py`, `k8s/` |
| 06 · Vigilar y reentrenar | `compose.vigilancia.yaml`, `vigilancia/`, `deriva.py`, `acierto.py` |
| 07 · La nube | `docker/nube.Dockerfile`, `nube.py`, `lanzar.py`, `infra/` |
| 08 · LLMOps y proyecto | `llm/`, `motivos.py`, `rastro.py`, `desde_cero.sh`, `MODELO.md`, `AVERIAS.md` |

Los `.py` sin carpeta están en `src/compas/` y se lanzan con `uv run python -m compas.<nombre>`. La fecha de trabajo se cambia con `COMPAS_HOY=2026-08-31`.

## Pruebas

```bash
make pruebas                    # ruff y pytest
make avisos                     # las reglas de Prometheus, sin esperar a una avería
terraform -chdir=infra init && terraform -chdir=infra test
```

## Lo que conviene saber

- Airflow va en su propio entorno, con `airflow.sh`. Ocupa el puerto 8080.
- Evidently 0.7.23 no arranca con pandas 3: instálalo en otro entorno con `pandas<3`.
- La nube es de mentira: `infra/simulada.sh` explica cómo practicar con moto. No se ha creado nada en una cuenta real.
- Las claves de `.env.ejemplo` son para tu ordenador. Cámbialas si lo abres a alguien más.
- El modelo de lenguaje del módulo 08 se baja aparte de Hugging Face: `Qwen/Qwen2.5-1.5B-Instruct-GGUF`.
