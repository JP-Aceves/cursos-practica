import { FichaCurso } from "./components/FichaCurso";

export default function App() {
  return (
    <div className="flex items-start gap-4 p-4">
      <aside className="w-[16rem]">
        <FichaCurso titulo="Introducción a Git" horas={6} />
      </aside>
      <main className="w-[36rem]">
        <FichaCurso titulo="Introducción a Git" horas={6} />
      </main>
    </div>
  );
}
