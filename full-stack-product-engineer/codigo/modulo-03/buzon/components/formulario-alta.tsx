"use client";

import { useActionState, useEffect, useRef } from "react";
import { crearSugerencia } from "@/lib/acciones";
import type { ErroresAlta } from "@/lib/alta";
import { ETIQUETAS } from "@/shared/etiquetas";
import { Campo } from "@/components/campo";
import { Button } from "@/components/ui/button";
import { Casilla } from "@/components/casilla";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
        <Input id="titulo" name="titulo" defaultValue={valores.titulo} {...props("titulo")} />
      </Campo>
      <Campo id="etiquetas" etiqueta="Etiquetas (hasta 5)" error={error("etiquetas")} grupo>
        {ETIQUETAS.map((e) => (
          <Label key={e} className="gap-1.5 font-normal">
            <Casilla name="etiquetas" value={e} defaultChecked={valores.etiquetas.includes(e)} {...props("etiquetas")} />
            {e}
          </Label>
        ))}
      </Campo>
      <div role="status" className="min-h-5 text-sm text-destructive">
        {estado && !estado.ok ? estado.mensaje : null}
      </div>
      <Button type="submit" disabled={pendiente} className="w-fit">
        {pendiente ? "Enviando…" : "Enviar sugerencia"}
      </Button>
    </form>
  );
}
