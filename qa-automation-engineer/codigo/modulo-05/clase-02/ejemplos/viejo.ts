import http from 'k6/http';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  scenarios: {
    antiguo: { executor: 'externally-controlled', vus: 1, maxVUs: 2, duration: '5s' },
  },
};

export default function (): void {
  http.get(`${URL_API}/salud`);
}
