import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Librería Brote",
  description: "Catálogo de ejemplo del módulo de rendimiento web",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
