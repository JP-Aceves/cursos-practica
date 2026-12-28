import type { ReactNode } from "react";

export function Campo({
  id,
  etiqueta,
  error,
  grupo = false,
  children,
}: {
  id: string;
  etiqueta: string;
  error?: string;
  grupo?: boolean;
  children: ReactNode;
}) {
  const mensaje = (
    <p id={`${id}-error`} className="min-h-5 text-sm text-red-600">
      {error}
    </p>
  );
  if (grupo) {
    return (
      <fieldset aria-describedby={`${id}-error`} className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{etiqueta}</legend>
        <div className="flex flex-wrap gap-3">{children}</div>
        {mensaje}
      </fieldset>
    );
  }
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {etiqueta}
      </label>
      {children}
      {mensaje}
    </div>
  );
}
