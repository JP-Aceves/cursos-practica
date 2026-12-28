// Regla: una página muestra como máximo 20 resultados.
// Esta versión tiene un defecto: compara con === donde debía comparar con <=.
export function cabeEnPagina(resultados: number): boolean {
  return resultados === 20;
}
