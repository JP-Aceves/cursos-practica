import http from 'k6/http';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

const salud = http.get(`${URL_API}/salud`);

export default function (): void {
  console.log(`salud: ${salud.status}`);
}
