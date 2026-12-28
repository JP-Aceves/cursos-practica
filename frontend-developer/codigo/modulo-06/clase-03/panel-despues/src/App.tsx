import { useEffect, useRef, useState } from "react";
import { Aviso } from "./components/Aviso";
import { Boton } from "./components/Boton";
import { ConfirmarQuitar } from "./components/ConfirmarQuitar";
import { FichaCurso } from "./components/FichaCurso";
import { InterruptorTema } from "./components/InterruptorTema";
import { Pagina } from "./components/Pagina";
import { useAnunciar } from "./lib/useAnunciar";

const todos = [
  { titulo: "Git y GitHub", horas: 12 },
  { titulo: "SQL desde cero", horas: 16 },
  { titulo: "HTML y CSS", horas: 16 },
  { titulo: "JavaScript", horas: 17 },
];

type Vista = "cursos" | "resumen" | "accesibilidad";

function vistaActual(): Vista {
  if (location.hash === "#/resumen") return "resumen";
  if (location.hash === "#/accesibilidad") return "accesibilidad";
  return "cursos";
}

const titulos: Record<Vista, string> = {
  cursos: "Cursos",
  resumen: "Resumen",
  accesibilidad: "Accesibilidad",
};

export default function App() {
  const anunciar = useAnunciar();
  const [cursos, setCursos] = useState(todos);
  const [aQuitar, setAQuitar] = useState<string | null>(null);
  const [quitado, setQuitado] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [vista, setVista] = useState<Vista>(vistaActual);
  const lista = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const alCambiar = () => setVista(vistaActual());
    addEventListener("hashchange", alCambiar);
    return () => removeEventListener("hashchange", alCambiar);
  }, []);

  useEffect(() => {
    // Tras quitar un curso, el botón que se pulsó ya no existe: el foco va al título de la lista.
    if (quitado) lista.current?.focus();
  }, [quitado]);

  function guardar() {
    setGuardando(true);
    setTimeout(() => {
      setGuardando(false);
      anunciar("Avance guardado");
    }, 800);
  }

  return (
    <div className="mx-auto grid max-w-panel gap-6 p-4 md:p-8">
      <a
        href="#contenido"
        className="absolute -translate-y-[200%] rounded-ficha bg-superficie px-3 py-2 focus-visible:translate-y-0"
      >
        Saltar al contenido principal
      </a>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg font-bold">Panel de cursos</p>
        <nav aria-label="Principal" className="flex gap-4">
          <a href="#/">Cursos</a>
          <a href="#/resumen">Resumen</a>
          <a href="#/accesibilidad">Accesibilidad</a>
        </nav>
        <InterruptorTema />
      </header>

      <Pagina titulo={titulos[vista]}>
        {vista === "resumen" && <p>{cursos.reduce((suma, c) => suma + c.horas, 0)} horas en total.</p>}
        {vista === "accesibilidad" && (
          <section className="grid max-w-[48rem] gap-3">
            <p>
              Este panel se ha llevado a WCAG 2.2 AA en sus componentes. Se ha comprobado con teclado, con el árbol de accesibilidad de
              Chrome y con una herramienta automática.
            </p>
            <p>No se ha probado todavía con NVDA ni con VoiceOver.</p>
            <p>
              Si algo no funciona, escribe a <a href="mailto:accesibilidad@panel.example">accesibilidad@panel.example</a>.
            </p>
          </section>
        )}
        {vista === "cursos" && (
          <>
            <Aviso>Tienes {cursos.length} cursos en marcha.</Aviso>
            <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
              <section aria-labelledby="siguiente" className="grid content-start gap-3">
                <h2 id="siguiente" className="text-lg font-semibold">
                  Siguiente
                </h2>
                {cursos[0] && (
                  <FichaCurso titulo={cursos[0].titulo} horas={cursos[0].horas} onQuitar={() => setAQuitar(cursos[0].titulo)} />
                )}
                <Boton tamano="g" onClick={guardar}>
                  {guardando && (
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-marca-contraste border-t-transparent motion-reduce:animate-none"
                    />
                  )}
                  Guardar avance
                </Boton>
              </section>
              <section aria-labelledby="todos" className="grid gap-3">
                <h2 id="todos" ref={lista} tabIndex={-1} className="text-lg font-semibold">
                  Todos los cursos
                </h2>
                {cursos.map((c) => (
                  <FichaCurso key={c.titulo} titulo={c.titulo} horas={c.horas} onQuitar={() => setAQuitar(c.titulo)} />
                ))}
              </section>
            </div>
          </>
        )}
      </Pagina>

      {aQuitar && (
        <ConfirmarQuitar
          curso={aQuitar}
          onCancelar={() => setAQuitar(null)}
          onConfirmar={() => {
            setCursos(cursos.filter((c) => c.titulo !== aQuitar));
            anunciar(`Curso «${aQuitar}» quitado`);
            setQuitado(aQuitar);
            setAQuitar(null);
          }}
        />
      )}
    </div>
  );
}
