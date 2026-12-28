import { createContext, useContext } from "react";

export type Nivel = "polite" | "assertive";

export const Anuncio = createContext<(texto: string, nivel?: Nivel) => void>(() => {});

export const useAnunciar = () => useContext(Anuncio);
