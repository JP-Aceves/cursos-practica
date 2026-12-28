import express from 'express';
const app = express();
app.use(express.json());
app.query('/buscar', (req, res) => { res.json({ recibido: req.body }); });
app.listen(3000, () => console.log('query escuchando'));
