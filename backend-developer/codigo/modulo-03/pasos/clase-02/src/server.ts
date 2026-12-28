import { crearApp } from './app.ts';

const puerto = Number(process.env.PORT ?? 3000);
const app = crearApp();

app.listen(puerto, () => {
  console.log(JSON.stringify({ msg: 'Taquilla escuchando', puerto }));
});
