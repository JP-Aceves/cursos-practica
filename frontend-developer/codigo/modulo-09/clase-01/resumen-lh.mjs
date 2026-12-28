// Imprime lo esencial de un informe de Lighthouse en JSON.
import { readFileSync } from 'node:fs';

const r = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const t = r.configSettings.throttling;
console.log(`Lighthouse ${r.lighthouseVersion}, ${r.configSettings.formFactor}, CPU x${t.cpuSlowdownMultiplier}, RTT ${t.rttMs} ms, ${t.throughputKbps} Kbps`);
console.log('puntuación', Math.round(r.categories.performance.score * 100));
for (const id of ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift']) {
  console.log(id.padEnd(26), r.audits[id].displayValue);
}
console.log('INP'.padEnd(26), r.audits['inp-breakdown-insight'].scoreDisplayMode);
