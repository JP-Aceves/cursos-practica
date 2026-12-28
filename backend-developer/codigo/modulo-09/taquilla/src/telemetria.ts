// Se carga antes que la API: node --import ./src/telemetria.ts src/server.ts
// Sin OTEL_EXPORTER_OTLP_ENDPOINT no hace nada: los tests y el desarrollo local no necesitan un Collector.
import { register } from 'node:module';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { metrics } from '@opentelemetry/api';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ExpressInstrumentation, ExpressLayerType } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { NodeSDK } from '@opentelemetry/sdk-node';

const capas = [ExpressLayerType.MIDDLEWARE, ExpressLayerType.ROUTER];

if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
  // En ESM hace falta este gancho de carga
  const gancho = '@opentelemetry/instrumentation/hook.mjs';
  register(gancho, import.meta.url);

  const lector = new PeriodicExportingMetricReader({
    exporter: new OTLPMetricExporter(),
    exportIntervalMillis: 5_000,
  });
  const sdk = new NodeSDK({
    traceExporter: new OTLPTraceExporter(),
    metricReaders: [lector],
    instrumentations: [
      new HttpInstrumentation(),
      new ExpressInstrumentation({ ignoreLayersType: capas }),
      new PgInstrumentation(),
    ],
  });
  sdk.start();

  // Saturación: cuánto se retrasa el bucle de eventos (módulo 02)
  const bucle = monitorEventLoopDelay({ resolution: 10 });
  bucle.enable();
  metrics
    .getMeter('taquilla')
    .createObservableGauge('taquilla.bucle.retraso_p99', { unit: 's' })
    .addCallback((o) => {
      o.observe(bucle.percentile(99) / 1e9);
      bucle.reset();
    });

  process.once('SIGTERM', () => void sdk.shutdown());
}
