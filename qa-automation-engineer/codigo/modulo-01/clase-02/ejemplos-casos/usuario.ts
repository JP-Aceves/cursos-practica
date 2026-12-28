// Regla de Colmado: el nombre de usuario tiene de 3 a 20 caracteres.
export function nombreValido(nombre: string): boolean {
  return nombre.length >= 3 && nombre.length <= 20;
}
