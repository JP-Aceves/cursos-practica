// ¿Intercepta nock el fetch nativo de Node? ¿Y qué pasa con una llamada que nadie simuló?
import nock from 'nock';

nock.disableNetConnect();

nock('https://correo.example').post('/enviar').reply(202, { id: 'abc' });
const simulada = await fetch('https://correo.example/enviar', { method: 'POST', body: '{}' });
console.log('simulada:', simulada.status, await simulada.json());

try {
  await fetch('https://otro.example/enviar', { method: 'POST', body: '{}' });
} catch (err) {
  console.log('sin simular:', String((err as Error).cause ?? err));
}

nock('https://correo.example').post('/enviar').replyWithError('conexión rota');
try {
  await fetch('https://correo.example/enviar', { method: 'POST', body: '{}' });
} catch (err) {
  console.log('replyWithError:', String((err as Error).cause ?? err));
}
