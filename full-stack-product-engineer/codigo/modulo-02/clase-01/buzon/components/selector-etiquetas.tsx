"use client";

import type { Ref } from "react";
import { ETIQUETAS } from "@/shared/etiquetas";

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
  ref?: Ref<HTMLInputElement>;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  function alternar(etiqueta: string) {
    onChange(value.includes(etiqueta) ? value.filter((e) => e !== etiqueta) : [...value, etiqueta]);
  }

  return (
    <>
      {ETIQUETAS.map((e, i) => (
        <label key={e} className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={value.includes(e)}
            onChange={() => alternar(e)}
            onBlur={onBlur}
            ref={i === 0 ? ref : undefined}
            {...aria}
          />
          {e}
        </label>
      ))}
    </>
  );
}
