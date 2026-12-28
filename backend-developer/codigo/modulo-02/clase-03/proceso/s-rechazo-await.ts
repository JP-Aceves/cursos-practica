async function fallar() {
  throw new Error('dentro de async');
}
fallar();
setTimeout(() => console.log('esto no llega a imprimirse'), 100);
