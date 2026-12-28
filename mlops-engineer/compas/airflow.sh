#!/usr/bin/env bash
# airflow.sh: Airflow en este ordenador, solo para aprender. La pantalla, en localhost:8080
set -euo pipefail
export COMPAS=$PWD AIRFLOW_HOME=$PWD/.airflow
export AIRFLOW__CORE__DAGS_FOLDER=$PWD/dags AIRFLOW__CORE__LOAD_EXAMPLES=False
export AIRFLOW__CORE__SIMPLE_AUTH_MANAGER_ALL_ADMINS=True
export MLFLOW_TRACKING_URI=http://localhost:5000
if [ ! -d .airflow/venv ]; then
  uv venv --python 3.13 .airflow/venv
  uv pip install --python .airflow/venv apache-airflow==3.4.1 \
    apache-airflow-providers-standard apache-airflow-providers-cncf-kubernetes
fi
export PATH=$PWD/.airflow/venv/bin:$PATH
exec airflow "${@:-standalone}"
