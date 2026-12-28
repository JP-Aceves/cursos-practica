import http from 'k6/http';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  scenarios: {
    abierto: {
      executor: 'constant-arrival-rate',
      rate: 6,
      timeUnit: '1s',
      duration: '15s',
      preAllocatedVUs: 2,
      maxVUs: 20,
    },
  },
};

export default function (): void {
  http.get(`${URL_API}/productos/1`);
}
