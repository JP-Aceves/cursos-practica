"""Receptor de webhooks de Alertmanager: escribe una línea por alerta, con la hora y la ruta (guardia o tickets)."""
import json, time
from http.server import BaseHTTPRequestHandler, HTTPServer


class H(BaseHTTPRequestHandler):
    def do_POST(self):
        cuerpo = json.loads(self.rfile.read(int(self.headers["content-length"])))
        for a in cuerpo["alerts"]:
            print(time.strftime("%H:%M:%S"), self.path, cuerpo["status"], a["labels"].get("alertname"), a["labels"].get("severity"),
                  json.dumps(a["annotations"], ensure_ascii=False), flush=True)
        self.send_response(200)
        self.end_headers()

    def log_message(self, *a):
        pass


HTTPServer(("0.0.0.0", 5001), H).serve_forever()
