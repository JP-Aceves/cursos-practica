import { useContador } from './useContador.ts';

function Contador({ nombre }: { nombre: string }) {
  const { valor, sumar } = useContador();
  return <button onClick={sumar}>{nombre}: {valor}</button>;
}

export function DosContadores() {
  return (
    <div>
      <Contador nombre="A" />
      <Contador nombre="B" />
    </div>
  );
}
