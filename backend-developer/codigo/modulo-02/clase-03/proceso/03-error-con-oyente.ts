import { EventEmitter } from 'node:events';

const fuente = new EventEmitter();
fuente.on('error', (error: Error) => console.log('tratado:', error.message));
fuente.emit('error', new Error('se cayó la conexión'));
console.log('el proceso sigue');
