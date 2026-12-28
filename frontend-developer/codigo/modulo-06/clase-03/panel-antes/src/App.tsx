import { useEffect, useState } from "react";
import { Aviso } from "./components/Aviso";
import { Boton } from "./components/Boton";
import { ConfirmarQuitar } from "./components/ConfirmarQuitar";
import { FichaCurso } from "./components/FichaCurso";
import { InterruptorTema } from "./components/InterruptorTema";

const todos = [
  { titulo: "Git y GitHub", horas: 12 },
  { titulo: "SQL desde cero", horas: 16 },
  { titulo: "HTML y CSS", horas: 16 },
  { titulo: "JavaScript", horas: 17 },
];

type Vista = "cursos" | "resumen";

function vistaActual(): Vista {
  return location.hash === "#/resumen" ? "resumen" : "cursos";
}

export default function App() {
  const [cursos, setCursos] = useState(todos);
  const [aQuitar, setAQuitar] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [vista, setVista] = useState<Vista>(vistaActual);

  useEffect(() => {
    const alCambiar = () => setVista(vistaActual());
    addEventListener("hashchange", alCambiar);
    return () => removeEventListener("hashchange", alCambiar);
  }, []);

  function guardar() {
    setGuardando(true);
    setTimeout(() => {
      setGuardando(false);
      setGuardado(true);
      setTimeout(() => setGuardado(false), 3000);
    }, 800);
  }

  return (
    <div className="mx-auto grid max-w-panel gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Panel de cursos</h1>
        <nav className="flex gap-4">
          <a href="#/">Cursos</a>
          <a href="#/resumen">Resumen</a>
        </nav>
        <InterruptorTema />
      </header>

      <Aviso>Tienes {cursos.length} cursos en marcha.</Aviso>
      {guardado && <Aviso>Avance guardado.</Aviso>}

      {vista === "resumen" ? (
        <main className="grid gap-3">
          <h2 className="text-lg font-semibold">Resumen</h2>
          <p>{cursos.reduce((suma, c) => suma + c.horas, 0)} horas en total.</p>
        </main>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <aside className="grid content-start gap-3">
            <h2 className="text-lg font-semibold">Siguiente</h2>
            {cursos[0] && (
              <FichaCurso titulo={cursos[0].titulo} horas={cursos[0].horas} onQuitar={() => setAQuitar(cursos[0].titulo)} />
            )}
            <Boton tamano="g" onClick={guardar}>
              {guardando && <span className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-marca-contraste border-t-transparent" />}
              Guardar avance
            </Boton>
          </aside>
          <main className="grid gap-3">
            <h2 className="text-lg font-semibold">Todos los cursos</h2>
            {cursos.map((c) => (
              <FichaCurso key={c.titulo} titulo={c.titulo} horas={c.horas} onQuitar={() => setAQuitar(c.titulo)} />
            ))}
          </main>
        </div>
      )}

      {aQuitar && (
        <ConfirmarQuitar
          curso={aQuitar}
          onCancelar={() => setAQuitar(null)}
          onConfirmar={() => {
            setCursos(cursos.filter((c) => c.titulo !== aQuitar));
            setAQuitar(null);
          }}
        />
      )}
    </div>
  );
}
