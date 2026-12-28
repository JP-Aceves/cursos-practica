export default function App() {
  return (
    <section
      style={{ "--marca": "#0d8c59" } as React.CSSProperties}
      className="m-4 flex items-center gap-3 rounded border p-4 shadow-sm"
    >
      <div className="flex-shrink-0 bg-gradient-to-r from-marca-100 to-marca-600 p-4 dark:to-black">
        <p className="!mt-0 bg-black bg-opacity-50 p-2 text-white">Curso de Git</p>
      </div>
      <button className="btn outline-none focus:ring bg-[--marca]">Abrir</button>
    </section>
  );
}
