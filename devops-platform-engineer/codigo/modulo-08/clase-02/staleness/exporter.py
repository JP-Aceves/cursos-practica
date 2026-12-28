"""Dos métricas: una sin marca de tiempo (Prometheus pone la suya) y otra con la marca de tiempo escrita por el exporter."""
import time
from http.server import BaseHTTPRequestHandler, HTTPServer


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        ms = int(time.time() * 1000)
        cuerpo = f"# TYPE sin_marca gauge\nsin_marca 1\n# TYPE con_marca gauge\ncon_marca 1 {ms}\n".encode()
        self.send_response(200)
        self.send_header("content-type", "text/plain; version=0.0.4")
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *a):
        pass


HTTPServer(("0.0.0.0", 8000), H).serve_forever()
