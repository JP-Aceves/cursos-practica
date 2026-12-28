// Disponibilidad en «nueves»: cuánto puede caerse un servicio al año, y cómo se combinan dos piezas.
const HORAS_AÑO = 365 * 24;
const caida = (a: number) => {
  const min = (1 - a) * HORAS_AÑO * 60;
  return `${Math.floor(min / 60)} h ${(min % 60).toFixed(0)} min`;
};
for (const a of [0.99, 0.999, 0.9999]) console.log(`${(a * 100).toFixed(2)} %  ->  ${caida(a)} al año`);

const serie = (...as: number[]) => as.reduce((x, y) => x * y, 1);
const paralelo = (...as: number[]) => 1 - as.reduce((x, y) => x * (1 - y), 1);
const pct = (a: number) => `${(a * 100).toFixed(4)} %`;

const api = 0.999;
const postgres = 0.999;
console.log('API y Postgres en serie        :', pct(serie(api, postgres)));
console.log('dos réplicas de la API         :', pct(paralelo(api, api)));
console.log('dos réplicas y Postgres, serie :', pct(serie(paralelo(api, api), postgres)));
