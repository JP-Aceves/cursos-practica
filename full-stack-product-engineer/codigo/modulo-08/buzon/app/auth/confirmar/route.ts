import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/servidor";

// El enlace del correo trae el hash del token; el servidor lo canjea por una sesión.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const hash = searchParams.get("token_hash");
  const tipo = searchParams.get("type");
  if (hash && (tipo === "email" || tipo === "magiclink")) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: hash });
    if (!error) redirect("/");
  }
  redirect("/entrar?error=enlace");
}
