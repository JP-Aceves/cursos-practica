const mockNode = require('crypto');
const mockAbrir = jest.fn();
const mockGuardar = jest.fn();
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: (...a: unknown[]) => mockAbrir(...a) }));
jest.mock('expo-secure-store', () => ({ setItemAsync: (...a: unknown[]) => mockGuardar(...a) }));
jest.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => mockNode.randomBytes(n),
  digestStringAsync: async (_: string, t: string) => mockNode.createHash('sha256').update(t).digest('base64'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' }, CryptoEncoding: { BASE64: 'base64' },
}));
import { entrar, retoDe } from '../datos/sesion';

beforeEach(() => { mockGuardar.mockClear(); globalThis.fetch = jest.fn(async () => ({ ok: true, text: async () => '{}' })) as unknown as typeof fetch; });

test('el reto es el del ejemplo de la norma', async () => {
  expect(await retoDe('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});

test('guarda la sesión si la vuelta es la nuestra', async () => {
  mockAbrir.mockImplementation(async (u: string) =>
    ({ type: 'success', url: `es.senda.app:/vuelta?code=c1&state=${new URL(u).searchParams.get('state')}` }));
  expect(await entrar('https://api.senda.test')).toBe(true);
  expect(mockGuardar).toHaveBeenCalledTimes(1);
});

test('una vuelta ajena se ignora', async () => {
  mockAbrir.mockResolvedValue({ type: 'success', url: 'es.senda.app:/vuelta?code=robado&state=otro' });
  expect(await entrar('https://api.senda.test')).toBe(false);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
