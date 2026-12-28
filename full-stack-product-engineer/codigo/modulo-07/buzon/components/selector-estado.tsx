"use client";

import { EstadoSugerencia } from "@/shared/sugerencias";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SelectorEstado({ defaultValue }: { defaultValue: string }) {
  return (
    <Select name="estado" defaultValue={defaultValue}>
      <SelectTrigger aria-label="Estado" className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(["todas", ...EstadoSugerencia.options] as const).map((e) => (
          <SelectItem key={e} value={e}>
            {e}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
