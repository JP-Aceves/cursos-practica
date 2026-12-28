"use client";

import type { Ref } from "react";
import { ETIQUETAS } from "@/shared/etiquetas";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

// Un componente controlado: recibe la lista elegida y avisa de los cambios.
export function SelectorEtiquetas({
  value,
  onChange,
  onBlur,
  ref,
  ...aria
}: {
  value: string[];
  onChange: (elegidas: string[]) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLElement>;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  function alternar(etiqueta: string, marcada: boolean) {
    onChange(marcada ? [...value, etiqueta] : value.filter((e) => e !== etiqueta));
  }

  return (
    <>
      {ETIQUETAS.map((e, i) => (
        <Label key={e} className="gap-1.5 font-normal">
          <Checkbox
            checked={value.includes(e)}
            onCheckedChange={(marcada) => alternar(e, marcada)}
            onBlur={onBlur}
            ref={i === 0 ? ref : undefined}
            {...aria}
          />
          {e}
        </Label>
      ))}
    </>
  );
}
