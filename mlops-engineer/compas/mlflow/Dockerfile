FROM python:3.13-slim
RUN pip install --no-cache-dir mlflow==3.19.0 "psycopg[binary]" boto3
RUN useradd --uid 10001 --create-home mlflow
USER mlflow
EXPOSE 5000
