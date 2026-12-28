import { EventEmitter } from 'node:events';

const avisos = new EventEmitter();
avisos.on('nota', (texto: string) => console.log('oyente A', texto));
avisos.on('nota', (texto: string) => console.log('oyente B', texto));
console.log('antes de emit');
avisos.emit('nota', 'hola');
console.log('después de emit');

class Sensor extends EventEmitter {
  constructor() {
    super();
    this.emit('listo'); // nadie se ha suscrito
  }
}
const sensor = new Sensor();
sensor.on('listo', () => console.log('nunca'));
console.log('el evento listo se perdió');

const muchos = new EventEmitter();
for (let i = 0; i < 11; i++) muchos.on('x', () => {});
console.log('11 oyentes registrados', muchos.listenerCount('x'));
