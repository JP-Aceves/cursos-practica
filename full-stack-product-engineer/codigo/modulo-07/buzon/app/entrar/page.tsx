import Link from "next/link";
import { FormularioEntrar, FormularioEnlace } from "@/components/formularios-sesion";

export default function Entrar() {
  return (
    <div className="grid max-w-sm gap-8">
      <section className="grid gap-3">
        <h1 className="text-xl font-semibold">Entrar</h1>
        <FormularioEntrar />
      </section>
      <section className="grid gap-3">
        <h2 className="font-medium">O con un enlace por correo</h2>
        <FormularioEnlace />
      </section>
      <p className="text-sm">
        ¿Sin cuenta? <Link href="/registro" className="underline">Crear cuenta</Link>
      </p>
    </div>
  );
}
