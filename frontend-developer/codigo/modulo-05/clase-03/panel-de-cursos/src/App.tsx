import { Aviso } from "./components/Aviso";
import { Boton } from "./components/Boton";
import { FichaCurso } from "./components/FichaCurso";
import { InterruptorTema } from "./components/InterruptorTema";

const cursos = [
  { titulo: "Git y GitHub", horas: 12 },
  { titulo: "SQL desde cero", horas: 16 },
  { titulo: "HTML y CSS", horas: 16 },
  { titulo: "JavaScript", horas: 17 },
];

export default function App() {
  return (
    <div className="mx-auto grid max-w-panel gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Panel de cursos</h1>
        <InterruptorTema />
      </header>

      <Aviso>Tienes 4 cursos en marcha.</Aviso>
      <Aviso tono="peligro">No se pudo guardar el último avance.</Aviso>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <aside className="grid content-start gap-3">
          <h2 className="text-lg font-semibold">Siguiente</h2>
          <FichaCurso titulo={cursos[0].titulo} horas={cursos[0].horas} />
          <Boton tamano="g">Seguir donde lo dejé</Boton>
        </aside>
        <main className="grid gap-3">
          <h2 className="text-lg font-semibold">Todos los cursos</h2>
          {cursos.map((c) => (
            <FichaCurso key={c.titulo} titulo={c.titulo} horas={c.horas} />
          ))}
        </main>
      </div>
    </div>
  );
}
