"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { crearSugerenciaDesdeObjeto } from "@/lib/acciones";
import { NuevaSugerencia } from "@/shared/sugerencias";
import { Campo } from "@/components/campo";
import { boton, control } from "@/components/estilos";
import { SelectorEtiquetas } from "@/components/selector-etiquetas";

type Entrada = z.input<typeof NuevaSugerencia>;
type Salida = z.output<typeof NuevaSugerencia>;

export function FormularioAltaRhf() {
  const router = useRouter();
  const {
    register,
    control: controlRhf,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Entrada, unknown, Salida>({
    resolver: zodResolver(NuevaSugerencia),
    mode: "onTouched",
    defaultValues: { titulo: "", etiquetas: [] },
  });

  const props = (campo: keyof Entrada) => ({
    "aria-invalid": errors[campo] ? true : undefined,
    "aria-describedby": `${campo}-error`,
  });

  async function enviar(datos: Salida) {
    const r = await crearSugerenciaDesdeObjeto(datos);
    if (r.ok) {
      router.push(`/sugerencias/${r.id}`);
      return;
    }
    for (const [campo, mensajes] of Object.entries(r.errores)) {
      setError(campo as keyof Entrada, { message: mensajes[0] });
    }
    if (r.mensaje) setError("root", { message: r.mensaje });
  }

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="grid gap-2">
      <Campo id="titulo" etiqueta="Título" error={errors.titulo?.message}>
        <input id="titulo" className={control} {...register("titulo")} {...props("titulo")} />
      </Campo>
      <Campo id="etiquetas" etiqueta="Etiquetas (hasta 5)" error={errors.etiquetas?.message} grupo>
        <Controller
          control={controlRhf}
          name="etiquetas"
          render={({ field }) => <SelectorEtiquetas {...field} {...props("etiquetas")} />}
        />
      </Campo>
      <div role="status" className="min-h-5 text-sm text-red-600">
        {errors.root?.message}
      </div>
      <button type="submit" disabled={isSubmitting} className={boton}>
        {isSubmitting ? "Enviando…" : "Enviar sugerencia"}
      </button>
    </form>
  );
}
