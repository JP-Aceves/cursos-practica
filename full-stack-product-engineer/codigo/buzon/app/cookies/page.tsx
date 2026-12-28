export const metadata = { title: "Cookies · Buzón de sugerencias" };

export default function Cookies() {
  return (
    <div className="grid max-w-prose gap-3 text-sm">
      <h1 className="text-xl font-semibold">Cookies y analítica</h1>
      <p>El Buzón mide qué partes del producto se usan con PostHog, en su región de la Unión Europea.</p>
      <p>
        Si aceptas, guardamos una cookie propia con un identificador que no cambia y, al entrar, lo unimos al id de tu cuenta. Si
        rechazas, no guardamos nada en tu navegador (solo tu elección) y contamos tu visita con un código que se calcula en el
        servidor y cambia cada día.
      </p>
      <p>Puedes cambiar tu elección en cualquier momento con «Configurar cookies», al pie de cada página.</p>
    </div>
  );
}
