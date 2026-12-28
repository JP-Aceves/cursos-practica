import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge no conoce el nombre «ficha» del radio propio: se le dice aquí.
const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ["ficha"] } },
});

export function cn(...entradas: ClassValue[]) {
  return twMerge(clsx(entradas));
}
