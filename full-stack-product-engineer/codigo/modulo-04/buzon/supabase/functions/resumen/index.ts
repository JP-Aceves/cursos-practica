import "@supabase/functions-js/edge-runtime.d.ts"
import { withSupabase } from "@supabase/server"

// Cuenta las sugerencias que ve quien llama. `ctx.supabase` lleva su sesión, así que
// RLS decide qué filas cuentan; `ctx.supabaseAdmin` las vería todas y aquí no se usa.
export default {
  fetch: withSupabase({ auth: "user" }, async (_req, ctx) => {
    const { count, error } = await ctx.supabase
      .from("sugerencias")
      .select("*", { count: "exact", head: true })

    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ visibles: count })
  }),
}
