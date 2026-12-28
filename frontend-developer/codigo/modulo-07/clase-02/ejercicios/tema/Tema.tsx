export function Tema() {
  const oscuro = window.matchMedia('(prefers-color-scheme: dark)').matches
  return <p>Tu sistema usa el modo {oscuro ? 'oscuro' : 'claro'}</p>
}
