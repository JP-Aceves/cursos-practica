const Estado = { Abierta: 'abierta', Cerrada: 'cerrada' } as const;
type Estado = (typeof Estado)[keyof typeof Estado];
const e: Estado = Estado.Cerrada;
console.log(e, Object.values(Estado));
