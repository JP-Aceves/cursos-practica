"""Registro npm privado de mentira: sirve @taquilla/aviso solo con el token correcto."""
import base64, hashlib, io, json, os, tarfile
from http.server import BaseHTTPRequestHandler, HTTPServer

TOKEN = os.environ["TOKEN"]
NOMBRE, VERSION = "@taquilla/aviso", "1.0.0"


def paquete() -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        for nombre, texto in {
            "package/package.json": json.dumps({"name": NOMBRE, "version": VERSION, "main": "index.js"}),
            "package/index.js": "module.exports = () => 'aviso enviado';\n",
        }.items():
            datos = texto.encode()
            info = tarfile.TarInfo(nombre)
            info.size = len(datos)
            tar.addfile(info, io.BytesIO(datos))
    return buf.getvalue()


TGZ = paquete()


class Manejador(BaseHTTPRequestHandler):
    def responder(self, codigo, cuerpo, tipo="application/json"):
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.headers.get("Authorization") != f"Bearer {TOKEN}":
            print("401", self.path, flush=True)
            return self.responder(401, b'{"error":"token requerido"}')
        print("200", self.path, flush=True)
        if self.path.endswith(".tgz"):
            return self.responder(200, TGZ, "application/octet-stream")
        host = self.headers["Host"]
        meta = {
            "name": NOMBRE,
            "dist-tags": {"latest": VERSION},
            "versions": {VERSION: {
                "name": NOMBRE, "version": VERSION,
                "dist": {
                    "tarball": f"http://{host}/aviso-{VERSION}.tgz",
                    "shasum": hashlib.sha1(TGZ).hexdigest(),
                    "integrity": "sha512-" + base64.b64encode(hashlib.sha512(TGZ).digest()).decode(),
                },
            }},
        }
        self.responder(200, json.dumps(meta).encode())


HTTPServer(("0.0.0.0", 8080), Manejador).serve_forever()
