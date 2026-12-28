"""Los assets del pipeline: nombres de datos que importan, definidos fuera de cualquier DAG."""
from airflow.sdk import Asset

LAKE_RAW = Asset("lake_raw_trastienda")
