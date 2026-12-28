type Resultado = { ok: true; valor: number } | { ok: false; error: string };

function mostrar(resultado: Resultado): string {
  const { ok, valor, error } = resultado;
  return ok ? `valor ${valor}` : `error ${error}`;
}

function mostrarBien(resultado: Resultado): string {
  return resultado.ok ? `valor ${resultado.valor}` : `error ${resultado.error}`;
}
console.log(mostrar, mostrarBien);
