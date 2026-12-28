"use client";

import { useActionState, useEffect, useRef } from "react";
import { crearSugerencia } from "@/lib/acciones";
import type { ErroresAlta } from "@/lib/alta";
import { ETIQUETAS } from "@/shared/etiquetas";
import { Campo } from "@/components/campo";
import { boton, control } from "@/components/estilos";

export function FormularioAlta() {
  const [estado, accion, pendiente] = useActionState(crearSugerencia, null);
  const formulario = useRef<HTMLFormElement>(null);

  const errores: ErroresAlta = estado && !estado.ok ? estado.errores : {};
  const valores = estado && !estado.ok ? estado.valores : { titulo: "", etiquetas: [] };
  const error = (campo: keyof ErroresAlta) => errores[campo]?.[0];
  const props = (campo: keyof ErroresAlta) => ({
    "aria-invalid": error(campo) ? true : undefined,
    "aria-describedby": `${campo}-error`,
  });

  // Mover el foco es hablar con el DOM, no con el estado: un Effect sí cabe aquí.
  useEffect(() => {
    formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [estado]);

  return (
    <form ref={formulario} action={accion} noValidate className="grid gap-2">
      <Campo id="titulo" etiqueta="Título" error={error("titulo")}>
        <input id="titulo" name="titulo" defaultValue={valores.titulo} className={control} {...props("titulo")} />
      </Campo>
      <Campo id="etiquetas" etiqueta="Etiquetas (hasta 5)" error={error("etiquetas")} grupo>
        {ETIQUETAS.map((e) => (
          <label key={e} className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              name="etiquetas"
              value={e}
              defaultChecked={valores.etiquetas.includes(e)}
              {...props("etiquetas")}
            />
            {e}
          </label>
        ))}
      </Campo>
      <div role="status" className="min-h-5 text-sm text-red-600">
        {estado && !estado.ok ? estado.mensaje : null}
      </div>
      <button type="submit" disabled={pendiente} className={boton}>
        {pendiente ? "Enviando…" : "Enviar sugerencia"}
      </button>
    </form>
  );
}
