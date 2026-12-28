import { FormularioAlta } from "@/components/formulario-alta";

export default function Nueva() {
  return (
    <div className="grid max-w-md gap-4">
      <h1 className="text-xl font-semibold">Nueva sugerencia</h1>
      <FormularioAlta />
    </div>
  );
}
