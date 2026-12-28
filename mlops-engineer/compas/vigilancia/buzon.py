"""Un buzón de mentira: imprime los avisos que le llegan."""

import json
from http.server import BaseHTTPRequestHandler, HTTPServer


class Buzon(BaseHTTPRequestHandler):
    def do_POST(self):
        cuerpo = json.loads(self.rfile.read(int(self.headers["content-length"])))
        for a in cuerpo["alerts"]:
            nota = a["annotations"]
            print(
                self.path, a["status"], a["labels"]["alertname"], nota["que"], flush=True
            )
            if a["status"] == "firing":
                print("   qué hacer:", nota["hacer"], flush=True)
        self.send_response(200)
        self.end_headers()

    def log_message(self, *a):
        pass


HTTPServer(("", 8080), Buzon).serve_forever()
