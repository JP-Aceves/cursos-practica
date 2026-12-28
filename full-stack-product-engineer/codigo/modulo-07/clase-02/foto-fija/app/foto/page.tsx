import { Suspense } from 'react';
import { connection } from 'next/server';

async function AlEjecutar() {
  await connection();
  return <p id="al-ejecutar">{process.env.ENTORNO_DEMO}</p>;
}

export default function Foto() {
  return (
    <>
      <p id="al-construir">{process.env.ENTORNO_DEMO}</p>
      <Suspense fallback={null}>
        <AlEjecutar />
      </Suspense>
    </>
  );
}
