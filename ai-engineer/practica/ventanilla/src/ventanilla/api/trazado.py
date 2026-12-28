"""Manda las trazas adonde diga el entorno. Los tramos los crean solos FastAPI y el SDK de Claude."""

import os

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

trazador = trace.get_tracer("ventanilla")


def encender() -> TracerProvider | None:
    """Solo si hay adónde mandarlas. La variable es la estándar de OpenTelemetry."""
    if "OTEL_EXPORTER_OTLP_ENDPOINT" not in os.environ:
        return None
    proveedor = TracerProvider(resource=Resource.create({"service.name": "ventanilla"}))
    proveedor.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
    trace.set_tracer_provider(proveedor)
    return proveedor
