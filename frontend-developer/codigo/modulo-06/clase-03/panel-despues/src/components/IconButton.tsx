import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
};

export function IconButton({ label, icon, className, ...resto }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "inline-grid size-6 place-items-center rounded-ficha focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca",
        className,
      )}
      {...resto}
    >
      <span aria-hidden="true" className="size-4">
        {icon}
      </span>
    </button>
  );
}
