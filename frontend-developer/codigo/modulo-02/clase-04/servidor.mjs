import { createServer } from "node:http";

export function arrancar() {
  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/lecturas.json") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify([{ id: 1, titulo: "Dune" }, { id: 2, titulo: "SICP" }]));
    } else if (url.pathname === "/lento") {
      await new Promise((ok) => setTimeout(ok, 200));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ tardo: 200 }));
    } else if (url.pathname === "/eco" && req.method === "POST") {
      let cuerpo = "";
      for await (const trozo of req) cuerpo += trozo;
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ contentType: req.headers["content-type"], cuerpo }));
    } else {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("No existe");
    }
  });
  return new Promise((ok) => servidor.listen(0, "127.0.0.1", () => ok(servidor)));
}
