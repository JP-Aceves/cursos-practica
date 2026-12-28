process.on('uncaughtException', (error, origen) => {
  console.error('limpio y salgo:', error.message, '(' + origen + ')');
  process.exit(1);
});
setTimeout(() => {
  throw new Error('fallo inesperado');
}, 10);
