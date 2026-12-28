import http from 'k6/http';
import { sleep } from 'k6';
import type { Options } from 'k6/options';

const URL_API = `${__ENV['COLMADO_URL'] ?? 'http://localhost:47100'}/api/v1`;

export const options: Options = {
  vus: 2,
  duration: '20s',
  thresholds: {
    http_req_duration: [{ threshold: 'p(95)<1', abortOnFail: true, delayAbortEval: '3s' }],
  },
};

export default function (): void {
  http.get(`${URL_API}/productos`);
  sleep(0.5);
}
