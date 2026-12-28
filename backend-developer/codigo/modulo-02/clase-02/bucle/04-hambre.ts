const modo = process.argv[2] ?? 'nextTick';
const inicio = performance.now();
let vueltas = 0;

setTimeout(() => {
  const ms = Math.round(performance.now() - inicio);
  console.log(`${modo}: el timer de 0 ms salta tras ${vueltas} vueltas y ${ms} ms`);
}, 0);

function trabajo() {
  if (++vueltas >= 1_000_000) return;
  if (modo === 'nextTick') process.nextTick(trabajo);
  else setImmediate(trabajo);
}
trabajo();
