import { useCallback, useState, type ReactNode } from "react";
import { Anuncio, type Nivel } from "../lib/useAnunciar";

export function Anunciador({ children }: { children: ReactNode }) {
  const [educado, setEducado] = useState("");
  const [urgente, setUrgente] = useState("");

  const anunciar = useCallback((texto: string, nivel: Nivel = "polite") => {
    const poner = nivel === "assertive" ? setUrgente : setEducado;
    poner(texto);
    // Se vacía para que un mensaje repetido vuelva a notarse como un cambio.
    setTimeout(() => poner(""), 500);
  }, []);

  return (
    <Anuncio.Provider value={anunciar}>
      {children}
      <div role="status" className="sr-only">
        {educado}
      </div>
      <div role="alert" className="sr-only">
        {urgente}
      </div>
    </Anuncio.Provider>
  );
}
