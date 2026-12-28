type Props = { activo: boolean; onCambiar: () => void }

export function BotonFavoritoFalso({ activo, onCambiar }: Props) {
  return (
    <div className="boton" data-activo={activo} onClick={onCambiar}>
      Favorito
    </div>
  )
}
