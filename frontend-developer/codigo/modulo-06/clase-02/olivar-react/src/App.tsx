import { useEffect, useState } from "react";
import { IconButton } from "./IconButton";
import { Pagina } from "./Pagina";

type Vista = "inicio" | "programas";

function vistaActual(): Vista {
  return location.hash === "#/programas" ? "programas" : "inicio";
}

export default function App() {
  const [vista, setVista] = useState<Vista>(vistaActual);

  useEffect(() => {
    const alCambiar = () => setVista(vistaActual());
    addEventListener("hashchange", alCambiar);
    return () => removeEventListener("hashchange", alCambiar);
  }, []);

  return (
    <>
      <nav aria-label="Principal">
        <a href="#/">Inicio</a> <a href="#/programas">Programas</a>
      </nav>
      <Pagina titulo={vista === "inicio" ? "Inicio" : "Programas"}>
        {vista === "inicio" ? (
          <p>Emisora de barrio, de lunes a viernes.</p>
        ) : (
          <>
            <p>La mañana, el mediodía y la noche.</p>
            <IconButton label="Silenciar programa" icon="×" />
          </>
        )}
      </Pagina>
    </>
  );
}
