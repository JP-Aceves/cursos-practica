import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';

const RETORNO = 'es.senda.app:/vuelta';

const base64Url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const alAzar = () => base64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));
export const retoDe = async (verificador: string) =>
  base64Url(await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256, verificador, { encoding: Crypto.CryptoEncoding.BASE64 }));

export async function entrar(base: string): Promise<boolean> {
  const verificador = alAzar(), estado = alAzar();
  const q = new URLSearchParams({
    response_type: 'code', client_id: 'senda-app', redirect_uri: RETORNO, state: estado,
    code_challenge: await retoDe(verificador), code_challenge_method: 'S256',
  });
  const r = await WebBrowser.openAuthSessionAsync(`${base}/entrar?${q}`, RETORNO);
  if (r.type !== 'success') return false;                 // la persona ha cerrado el navegador
  const vuelta = new URL(r.url).searchParams;
  if (vuelta.get('state') !== estado) return false;       // esa vuelta no es la nuestra
  const token = await fetch(`${base}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code: vuelta.get('code') ?? '', code_verifier: verificador,
    }).toString(),
  });
  if (!token.ok) return false;
  await SecureStore.setItemAsync('sesion', await token.text());   // cifrado por el sistema
  return true;
}
