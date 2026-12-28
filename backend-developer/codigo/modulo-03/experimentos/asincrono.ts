// Uso: node asincrono.ts 4   o   node asincrono.ts 5
import express4 from 'express4';
import express5 from 'express';

const express = process.argv[2] === '4' ? express4 : express5;
const app = express();

app.get('/falla', async (_req, _res) => {
  await Promise.resolve();
  throw new Error('boom');
});

app.use((err, _req, res, _next) => {
  res.status(500).json({
    error: 'llegó al manejador',
    mensaje: err.message,
  });
});

app.listen(3000, () => console.log(`Express ${process.argv[2]} escuchando`));
