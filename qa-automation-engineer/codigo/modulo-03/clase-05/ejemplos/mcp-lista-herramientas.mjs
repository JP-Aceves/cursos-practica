import { spawn } from 'node:child_process';

const servidor = spawn('npx', ['playwright', 'mcp', '--headless', '--browser', 'chromium', '--no-sandbox'], { stdio: ['pipe', 'pipe', 'inherit'] });
let buffer = '';
const pendientes = new Map();
servidor.stdout.on('data', (trozo) => {
  buffer += trozo.toString();
  let i;
  while ((i = buffer.indexOf('\n')) >= 0) {
    const linea = buffer.slice(0, i);
    buffer = buffer.slice(i + 1);
    if (!linea.trim()) continue;
    const mensaje = JSON.parse(linea);
    if (mensaje.id !== undefined && pendientes.has(mensaje.id)) pendientes.get(mensaje.id)(mensaje);
  }
});
let n = 0;
function pedir(metodo, params) {
  const id = ++n;
  return new Promise((resolver) => {
    pendientes.set(id, resolver);
    servidor.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method: metodo, params })}\n`);
  });
}
const inicio = await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '0' } });
console.log('servidor:', JSON.stringify(inicio.result.serverInfo));
servidor.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
const lista = await pedir('tools/list', {});
const nombres = lista.result.tools.map((t) => t.name);
console.log('herramientas:', nombres.length);
console.log(nombres.join(', '));
const nav = await pedir('tools/call', { name: 'browser_navigate', arguments: { url: 'http://localhost:47100/' } });
console.log(nav.result.content.map((c) => c.text).join('\n').split('\n').slice(0, 40).join('\n'));
servidor.kill();
process.exit(0);
