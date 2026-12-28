"""Genera paneles/taquilla.json. El JSON es lo que se versiona; este script solo evita escribirlo a mano."""
import json


def panel(i, titulo, x, y, w, h, objetivos, unidad=None, tipo="timeseries", ds="prometheus"):
    fuente = {"type": "prometheus" if ds == "prometheus" else "loki", "uid": ds}
    p = {
        "id": i, "title": titulo, "type": tipo,
        "gridPos": {"x": x, "y": y, "w": w, "h": h},
        "datasource": fuente,
        "targets": [dict(t, refId=chr(65 + k), datasource=fuente) for k, t in enumerate(objetivos)],
    }
    if unidad:
        p["fieldConfig"] = {"defaults": {"unit": unidad}, "overrides": []}
    return p


paneles = [
    panel(1, "Peticiones por segundo y ruta", 0, 0, 12, 8, [{"expr": "job_route:http_requests:rate5m", "legendFormat": "{{route}}"}], "reqps"),
    panel(2, "Proporción de errores 5xx (5 min)", 12, 0, 12, 8, [{"expr": "job:http_request_errors_per_request:ratio_rate5m", "legendFormat": "5xx"}], "percentunit"),
    panel(3, "Latencia p99 (5 min)", 0, 8, 12, 8, [{"expr": "job:http_request_duration_seconds:histogram_quantile99_rate5m", "legendFormat": "p99"}], "s"),
    panel(4, "Peticiones en curso", 12, 8, 12, 8, [{"expr": "http_requests_in_flight", "legendFormat": "en curso"}]),
    panel(5, "Logs de Taquilla (aviso o peor)", 0, 16, 24, 10, [{"expr": '{job="taquilla"} | json | level >= 40', "queryType": "range"}], None, "logs", "loki"),
]
tablero = {
    "uid": "taquilla", "title": "Taquilla · señales de oro", "schemaVersion": 41, "version": 1,
    "refresh": "10s", "time": {"from": "now-30m", "to": "now"}, "tags": ["taquilla"], "panels": paneles,
}
with open("paneles/taquilla.json", "w") as f:
    json.dump(tablero, f, ensure_ascii=False, indent=2)
