type Props = { onApuntar: () => void }

export function BotonApuntar({ onApuntar }: Props) {
  return (
    <button type="button" onClick={onApuntar}>
      Apuntarme
    </button>
  )
}
