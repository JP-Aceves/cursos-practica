type Props = { total: number; leidos: number };

export function Cabecera({ total, leidos }: Props) {
  return (
    <header>
      <h1>Mi biblioteca</h1>
      <p>
        {leidos} de {total} libros leídos
      </p>
    </header>
  );
}
