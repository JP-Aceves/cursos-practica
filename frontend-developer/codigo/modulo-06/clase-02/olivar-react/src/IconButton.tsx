import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
};

export function IconButton({ label, icon, ...resto }: Props) {
  return (
    <button type="button" aria-label={label} {...resto}>
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
