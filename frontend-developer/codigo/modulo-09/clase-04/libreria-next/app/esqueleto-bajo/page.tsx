import { Suspense } from 'react';
import { Catalogo, EsqueletoBajo } from '../_componentes/catalogo';

export default function EsqueletoBajoPagina() {
  return (
    <main>
      <h1>Librería Brote</h1>
      <p>Los títulos llegan de una consulta lenta.</p>
      <Suspense fallback={<EsqueletoBajo />}>
        <Catalogo />
      </Suspense>
      <section className="novedades">
        <h2>Novedades</h2>
        <p>Entran cada martes: novela, ensayo y un título en lengua extranjera con traducción reciente.</p>
        <p>Los pedidos de más de 25 euros se envían sin coste a cualquier punto de recogida cercano.</p>
        <p>Los clubes de lectura tienen un descuento fijo en cada pedido de diez ejemplares o más.</p>
      </section>
    </main>
  );
}
