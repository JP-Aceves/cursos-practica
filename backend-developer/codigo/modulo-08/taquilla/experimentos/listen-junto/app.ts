// Lo que pasa si la app y el listen() viven en el mismo fichero.
import express from 'express';

export const app = express();
app.get('/health', (_req, res) => { res.json({ estado: 'ok' }); });
app.listen(3000); // se ejecuta al importar el fichero
