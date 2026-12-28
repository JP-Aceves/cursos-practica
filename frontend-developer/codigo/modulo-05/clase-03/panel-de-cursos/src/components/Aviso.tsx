import type { ReactNode } from "react";
import { cn } from "../lib/cn";

const tonos = {
  info: "border-borde bg-transparent text-tinta",
  peligro: "border-peligro bg-transparent text-peligro",
} as const;

type Tono = keyof typeof tonos;

type Props = { tono?: Tono; className?: string; children: ReactNode };

export function Aviso({ tono = "info", className, children }: Props) {
  return (
    <p
      role={tono === "peligro" ? "alert" : "status"}
      className={cn(
        "rounded-ficha border px-4 py-3 text-sm",
        tonos[tono],
        className,
      )}
    >
      {children}
    </p>
  );
}
