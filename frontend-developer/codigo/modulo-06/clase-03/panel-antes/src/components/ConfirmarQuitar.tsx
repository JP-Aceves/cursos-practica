import { Boton } from "./Boton";

type Props = { curso: string; onConfirmar: () => void; onCancelar: () => void };

export function ConfirmarQuitar({ curso, onConfirmar, onCancelar }: Props) {
  return (
    <div className="fixed inset-0 grid place-items-center bg-tinta/50">
      <div role="dialog" className="grid gap-3 rounded-ficha bg-superficie p-6">
        <h2 className="text-lg font-semibold">¿Quitar «{curso}»?</h2>
        <p>Se borra tu avance en este curso.</p>
        <div className="flex gap-2">
          <Boton tono="secundario" onClick={onCancelar}>
            Cancelar
          </Boton>
          <Boton tono="peligro" onClick={onConfirmar}>
            Quitar
          </Boton>
        </div>
      </div>
    </div>
  );
}
