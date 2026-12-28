import express from 'express';

const app = express();

app.post('/antes', (req, res) => {
  res.json({ cuerpo: req.body ?? null });
});

app.use(express.json());

app.post('/despues', (req, res) => {
  res.json({ cuerpo: req.body ?? null });
});

app.listen(3000, () => console.log('orden escuchando'));
