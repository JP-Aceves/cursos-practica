"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { crearSugerenciaDesdeObjeto } from "@/lib/acciones";
import { NuevaSugerencia } from "@/shared/sugerencias";
import { Campo } from "@/components/campo";
import { SelectorEtiquetas } from "@/components/selector-etiquetas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Entrada = z.input<typeof NuevaSugerencia>;
type Salida = z.output<typeof NuevaSugerencia>;

export function FormularioAltaRhf() {
  const router = useRouter();
  const {
    register,
    control,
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
        <Input id="titulo" {...register("titulo")} {...props("titulo")} />
      </Campo>
      <Campo id="etiquetas" etiqueta="Etiquetas (hasta 5)" error={errors.etiquetas?.message} grupo>
        <Controller
          control={control}
          name="etiquetas"
          render={({ field }) => <SelectorEtiquetas {...field} {...props("etiquetas")} />}
        />
      </Campo>
      <div role="status" className="min-h-5 text-sm text-destructive">
        {errors.root?.message}
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-fit">
        {isSubmitting ? "Enviando…" : "Enviar sugerencia"}
      </Button>
    </form>
  );
}
