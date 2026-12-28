"""Sirve la carpeta del Huerto con cabeceras de caché y una cookie, solo para ver qué pasa."""
import hashlib
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()


class Manejador(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(RAIZ), **kwargs)

    def end_headers(self):
        ruta = self.path.split("?")[0]
        if ruta.endswith(".html") or ruta == "/":
            self.send_header("Cache-Control", "no-cache")
            self.send_header(
                "Set-Cookie",
                "visita=1; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600",
            )
        elif ruta.endswith((".css", ".svg")):
            self.send_header("Cache-Control", "max-age=31536000, immutable")
        super().end_headers()

    def send_head(self):
        # ETag sencillo para los HTML: un hash del contenido
        ruta = Path(self.translate_path(self.path))
        if ruta.suffix == ".html" and ruta.is_file():
            etag = '"' + hashlib.sha1(ruta.read_bytes()).hexdigest()[:12] + '"'
            if self.headers.get("If-None-Match") == etag:
                self.send_response(304)
                self.send_header("ETag", etag)
                self.end_headers()
                return None
            self._etag = etag
        return super().send_head()

    def send_response(self, code, message=None):
        super().send_response(code, message)
        if code == 200 and getattr(self, "_etag", None):
            self.send_header("ETag", self._etag)
            self._etag = None


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8742), Manejador).serve_forever()
