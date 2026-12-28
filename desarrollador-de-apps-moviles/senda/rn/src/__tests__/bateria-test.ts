import { avisoDeBateria } from '../datos/bateria';
import { RUTAS } from '../datos/ruta';

const mockNivel = jest.fn();
jest.mock('expo', () => ({ requireOptionalNativeModule: () => ({ nivel: () => mockNivel() }) }));
const { leerBateria } = require('../../modules/bateria');

test('pregunta el nivel al móvil', async () => {
  mockNivel.mockResolvedValue(18);
  expect(await leerBateria()).toBe(18);
});

test('si el móvil contesta con un error, no se sabe', async () => {
  mockNivel.mockRejectedValue(new Error('El móvil no dice el nivel'));
  expect(await leerBateria()).toBeNull();
});

test('avisa en la larga y calla en la corta', () => {
  expect(avisoDeBateria(RUTAS[2], 18)).toBe('Te queda un 18 % de batería para 4 h 53 min');
  expect(avisoDeBateria(RUTAS[1], 18)).toBeNull();
  expect(avisoDeBateria(RUTAS[2], 80)).toBeNull();
});
