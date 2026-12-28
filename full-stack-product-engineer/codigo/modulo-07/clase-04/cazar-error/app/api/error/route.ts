export function GET(request: Request) {
  request.headers.get('accept'); // leer la petición hace la ruta dinámica: se ejecuta por petición
  throw new Error('Fallo de prueba en el Buzón');
}
