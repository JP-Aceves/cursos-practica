import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn";

const boton = cva(
  "inline-flex items-center justify-center rounded-ficha font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-50",
  {
    variants: {
      tono: {
        primario: "bg-marca text-marca-contraste hover:bg-marca/90",
        secundario:
          "border border-borde bg-transparent text-tinta hover:bg-tinta/10",
        peligro:
          "bg-peligro text-superficie hover:bg-peligro/90 focus-visible:outline-peligro",
      },
      tamano: {
        m: "px-4 py-2 text-sm",
        g: "px-6 py-3 text-base",
      },
    },
    defaultVariants: { tono: "primario", tamano: "m" },
  },
);

type Props = ComponentProps<"button"> & VariantProps<typeof boton>;

export function Boton({ tono, tamano, className, ...resto }: Props) {
  return (
    <button className={cn(boton({ tono, tamano }), className)} {...resto} />
  );
}
