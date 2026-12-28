import type { Metadata } from "next";
import "./globals.css";
import { MedirVitals } from "./_componentes/medir-vitals";

export const metadata: Metadata = {
  title: "Librería Brote",
  description: "Catálogo de ejemplo del módulo de rendimiento web",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>
        <MedirVitals />
        {children}
      </body>
    </html>
  );
}
