import { FormularioAltaRhf } from "@/components/formulario-alta-rhf";

export default function NuevaRhf() {
  return (
    <div className="grid max-w-md gap-4">
      <h1 className="text-xl font-semibold">Nueva sugerencia (React Hook Form)</h1>
      <FormularioAltaRhf />
    </div>
  );
}
