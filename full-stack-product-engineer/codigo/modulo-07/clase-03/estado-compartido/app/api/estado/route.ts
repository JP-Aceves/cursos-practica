let ultimoUsuario = 'nadie';

export async function GET(request: Request) {
  const usuario = new URL(request.url).searchParams.get('usuario') ?? 'anonimo';
  const anterior = ultimoUsuario;
  ultimoUsuario = usuario;
  return Response.json({ tu: usuario, loQueVioLaPeticionAnterior: anterior });
}
