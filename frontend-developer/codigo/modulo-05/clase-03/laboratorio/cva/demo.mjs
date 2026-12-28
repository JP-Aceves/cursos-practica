import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { cva } from "class-variance-authority";

const boton = cva("rounded-md font-medium", {
  variants: {
    tono: { primario: "bg-marca text-white", peligro: "bg-peligro text-white" },
    tamano: { m: "px-4 py-2", g: "px-6 py-3" },
  },
  defaultVariants: { tono: "primario", tamano: "m" },
});

console.log("boton()                        ->", boton());
console.log("boton({ tono: 'peligro' })     ->", boton({ tono: "peligro", tamano: "g" }));
console.log("clsx(boton(), 'px-8')          ->", clsx(boton(), "px-8"));
console.log("twMerge(clsx(boton(), 'px-8')) ->", twMerge(clsx(boton(), "px-8")));
console.log("clsx('px-8', 'px-4')           ->", clsx("px-8", "px-4"));
console.log("twMerge('px-8', 'px-4')        ->", twMerge("px-8", "px-4"));
console.log("clsx('a', false && 'b', { c: true, d: false }, ['e'])->", clsx("a", false && "b", { c: true, d: false }, ["e"]));
console.log("boton({ class: 'px-8' })       ->", boton({ class: "px-8" }));
