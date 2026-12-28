const API = "http://localhost:47100/api/v1";

export async function pedir(ruta: string, opciones: RequestInit = {}) {
  return fetch(`${API}${ruta}`, {
    ...opciones,
    headers: { "content-type": "application/json", ...opciones.headers },
  });
}

export async function tokenDe(correo: string, contrasena: string): Promise<string> {
  const respuesta = await pedir("/sesiones", {
    method: "POST",
    body: JSON.stringify({ correo, contrasena }),
  });
  const cuerpo = (await respuesta.json()) as { token: string };
  return cuerpo.token;
}

export function como(token: string) {
  return { authorization: `Bearer ${token}` };
}
