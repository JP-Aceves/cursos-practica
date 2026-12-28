type Props = { color: "sky" | "amber" | "rose"; texto: string };

// Cada valor de la prop es una cadena completa.
const fondos = {
  sky: "bg-sky-100",
  amber: "bg-amber-100",
  rose: "bg-rose-100",
} as const;

export function EtiquetaBien({ color, texto }: Props) {
  return <span className={`${fondos[color]} px-2`}>{texto}</span>;
}
