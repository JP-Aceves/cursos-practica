import { SelectorEstado } from "@/components/selector-estado";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Filtros({ estado, q }: { estado: string; q: string }) {
  return (
    <form action="/" role="search" className="flex flex-wrap gap-2">
      <Input name="q" defaultValue={q} placeholder="Buscar" aria-label="Buscar sugerencias" className="w-56" />
      <SelectorEstado defaultValue={estado} />
      <Button type="submit" variant="outline">
        Filtrar
      </Button>
    </form>
  );
}
