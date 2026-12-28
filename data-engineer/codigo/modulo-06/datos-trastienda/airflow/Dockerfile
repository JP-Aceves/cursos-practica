FROM apache/airflow:3.4.0-python3.12

# Las restricciones fijan las versiones que Airflow 3.4.0 ha probado juntas.
# duckdb lo fijan ellas (2.0.0, no la 2.0.1 del venv); dbt no está en ellas: se fija aquí.
ARG CONSTRAINTS=https://raw.githubusercontent.com/apache/airflow/constraints-3.4.0/constraints-3.12.txt
RUN pip install --constraint "${CONSTRAINTS}" \
    "apache-airflow==3.4.0" duckdb dbt==2.0.12 pytest==9.2.0 \
 && pip check
