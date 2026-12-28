import Link from "next/link";
import { FormularioRegistro } from "@/components/formularios-sesion";

export default function Registro() {
  return (
    <div className="grid max-w-sm gap-4">
      <h1 className="text-xl font-semibold">Crear cuenta</h1>
      <FormularioRegistro />
      <p className="text-sm">
        ¿Ya tienes cuenta? <Link href="/entrar" className="underline">Entrar</Link>
      </p>
    </div>
  );
}
