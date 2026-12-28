type Props = { activo: boolean; onCambiar: () => void }

export function BotonFavorito({ activo, onCambiar }: Props) {
  return (
    <button type="button" aria-pressed={activo} onClick={onCambiar}>
      Favorito
    </button>
  )
}
