"""Un exporter de juguete: http_requests_total con 3 rutas y 5 códigos, y opcionalmente una etiqueta user_id."""
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

USUARIOS = int(os.environ.get("USUARIOS", "0"))
RUTAS = ["/eventos", "/compras", "/auth/login"]
CODIGOS = ["200", "201", "400", "404", "500"]


def cuerpo() -> bytes:
    lineas = ["# TYPE http_requests_total counter"]
    for r in RUTAS:
        for c in CODIGOS:
            if USUARIOS:
                lineas += [f'http_requests_total{{route="{r}",code="{c}",user_id="u{u}"}} 1' for u in range(USUARIOS)]
            else:
                lineas.append(f'http_requests_total{{route="{r}",code="{c}"}} 1')
    return ("\n".join(lineas) + "\n").encode()


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        datos = cuerpo()
        self.send_response(200)
        self.send_header("content-type", "text/plain; version=0.0.4")
        self.end_headers()
        self.wfile.write(datos)

    def log_message(self, *a):
        pass


HTTPServer(("0.0.0.0", 8000), H).serve_forever()
