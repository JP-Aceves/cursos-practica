import { useEffect, useRef, type ReactNode } from "react";

type Props = { titulo: string; children: ReactNode };

export function Pagina({ titulo, children }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const anterior = useRef<string | null>(null);

  useEffect(() => {
    document.title = `${titulo} · Radio Olivar`;
    // Solo se mueve el foco si ya había una página antes: no al cargar la web.
    if (anterior.current !== null && anterior.current !== titulo) {
      h1.current?.focus();
    }
    anterior.current = titulo;
  }, [titulo]);

  return (
    <main>
      <h1 ref={h1} tabIndex={-1}>
        {titulo}
      </h1>
      {children}
    </main>
  );
}
