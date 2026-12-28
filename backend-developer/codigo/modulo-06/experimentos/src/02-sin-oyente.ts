import { createClient } from 'redis';

// Un servidor que no existe y ningún oyente de 'error'
const cliente = createClient({ url: 'redis://no-existe:6379' });
await cliente.connect();
