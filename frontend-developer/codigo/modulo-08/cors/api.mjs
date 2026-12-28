import { createServer } from 'node:http'

createServer((req, res) => {
  console.log(req.method, req.url, 'origin:', req.headers.origin ?? '-')
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ libros: ['Niebla'] }))
}).listen(4000)
