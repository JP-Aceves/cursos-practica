console.log((await import('paquete-demo')).nombre);
console.log((await import('paquete-demo/utils.js')).util);
try {
  await import('paquete-demo/interno.js');
} catch (error) {
  console.log(error.code);
  console.log(error.message);
}
console.log((await import('./interno.js')).secreto);
