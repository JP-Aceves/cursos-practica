export const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
