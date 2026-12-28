import http from 'k6/http';
import { sleep } from 'k6';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  scenarios: {
    cerrado: { executor: 'constant-vus', vus: 4, duration: '15s' },
  },
};

export default function (): void {
  http.get(`${URL_API}/productos/1`);
  sleep(0.5);
}
