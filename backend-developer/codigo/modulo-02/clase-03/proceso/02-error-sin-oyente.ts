import { EventEmitter } from 'node:events';

const fuente = new EventEmitter();
fuente.emit('error', new Error('se cayó la conexión'));
console.log('esta línea no se ejecuta');
