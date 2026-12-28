type Props = { color: "sky" | "amber" | "rose"; texto: string };

// El nombre completo de la clase nunca aparece en el texto.
export function EtiquetaMal({ color, texto }: Props) {
  return <span className={`bg-${color}-100 px-2`}>{texto}</span>;
}
