import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Proveedores } from "@/components/proveedores";
import { Cabecera } from "@/components/cabecera";
import { BannerCookies, ConfigurarCookies } from "@/components/banner-cookies";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Buzón de sugerencias",
  description: "Sugerencias de los usuarios, votadas y clasificadas por el equipo",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Proveedores>
          <header className="border-b">
            <div className="mx-auto flex max-w-3xl items-center justify-between p-4">
              <Link href="/" className="font-semibold">
                Buzón de sugerencias
              </Link>
              <Suspense fallback={<span className="text-sm">…</span>}>
                <Cabecera />
              </Suspense>
            </div>
          </header>
          <main className="mx-auto max-w-3xl p-4">{children}</main>
          <footer className="mx-auto max-w-3xl p-4">
            <ConfigurarCookies />
          </footer>
          <BannerCookies />
        </Proveedores>
      </body>
    </html>
  );
}
