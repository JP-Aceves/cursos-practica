const peligrosa = /^(a+)+$/;
peligrosa.test('a'.repeat(10) + 'b'); // calentamiento

for (const n of [25, 26, 27, 28]) {
  const texto = 'a'.repeat(n) + 'b';
  const t = performance.now();
  peligrosa.test(texto);
  console.log(`${n} aes y una b: ${Math.round(performance.now() - t)} ms`);
}
