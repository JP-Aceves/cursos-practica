import { useEffect, useRef } from "react";
import { Boton } from "./Boton";

type Props = { curso: string; onConfirmar: () => void; onCancelar: () => void };

export function ConfirmarQuitar({ curso, onConfirmar, onCancelar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    dialogo.current?.showModal();
    cancelar.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="quitar-titulo"
      onClose={onCancelar}
      className="m-auto rounded-ficha bg-superficie p-6 text-tinta backdrop:bg-tinta/50"
    >
      <h2 id="quitar-titulo" className="text-lg font-semibold">
        ¿Quitar «{curso}»?
      </h2>
      <p className="my-3">Se borra tu avance en este curso.</p>
      <div className="flex gap-2">
        <Boton ref={cancelar} tono="secundario" onClick={() => dialogo.current?.close()}>
          Cancelar
        </Boton>
        <Boton tono="peligro" onClick={onConfirmar}>
          Quitar
        </Boton>
      </div>
    </dialog>
  );
}
