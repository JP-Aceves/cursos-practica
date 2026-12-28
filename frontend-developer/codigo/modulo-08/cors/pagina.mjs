import { createServer } from 'node:http'

const html = `<!doctype html>
<title>Página en otro origen</title>
<pre id="salida">pidiendo…</pre>
<script>
  fetch('http://localhost:5804/api/libros')
    .then((r) => r.json())
    .then((d) => (salida.textContent = JSON.stringify(d)))
    .catch((e) => (salida.textContent = 'Error: ' + e.message))
</script>`

createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(html)
}).listen(3000)
