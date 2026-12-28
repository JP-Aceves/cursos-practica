import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { LimiteDeError } from './componentes/LimiteDeError.tsx';
import { useEnLinea } from './hooks/useEnLinea.ts';
import Detalle from './paginas/Detalle.tsx';
import Inicio from './paginas/Inicio.tsx';

const Estadisticas = lazy(() => import('./paginas/Estadisticas.tsx'));

export default function App() {
  const enLinea = useEnLinea();

  return (
    <main>
      {!enLinea && <p>Sin conexión.</p>}
      <LimiteDeError respaldo={<p>Algo ha fallado. Recarga la página.</p>}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/libros/:id" element={<Detalle />} />
          <Route
            path="/estadisticas"
            element={
              <Suspense fallback={<p>Cargando estadísticas…</p>}>
                <Estadisticas />
              </Suspense>
            }
          />
        </Routes>
      </LimiteDeError>
    </main>
  );
}
