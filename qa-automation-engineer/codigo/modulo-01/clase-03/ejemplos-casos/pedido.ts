export type Estado = "creado" | "pagado" | "enviado" | "entregado" | "cancelado";
export type Evento = "pagar" | "enviar" | "entregar" | "cancelar";

// Estado actual -> evento -> estado siguiente. Lo que no está, no se permite.
const transiciones: Record<Estado, Partial<Record<Evento, Estado>>> = {
  creado: { pagar: "pagado", cancelar: "cancelado" },
  pagado: { enviar: "enviado", cancelar: "cancelado" },
  enviado: { entregar: "entregado" },
  entregado: {},
  cancelado: {},
};

export function siguiente(estado: Estado, evento: Evento): Estado | null {
  return transiciones[estado][evento] ?? null;
}
