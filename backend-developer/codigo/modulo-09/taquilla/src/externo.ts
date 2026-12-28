// Llamadas a un servicio externo: timeout en cada intento, reintentos con espera creciente y azar,
// un presupuesto de reintentos para todo el proceso y un interruptor que deja de llamar si falla seguido.
// Solo para operaciones idempotentes (GET): repetir una petición no puede cobrar dos veces.

export type EstadoInterruptor = 'cerrado' | 'abierto' | 'semiabierto';

export class Presupuesto {
  private fichas: number;
  private ultimo: number;
  private max: number;
  private recargaPorSeg: number;
  private reloj: () => number;
  constructor(max = 10, recargaPorSeg = 1, reloj: () => number = Date.now) {
    this.max = max;
    this.recargaPorSeg = recargaPorSeg;
    this.reloj = reloj;
    this.fichas = max;
    this.ultimo = reloj();
  }
  gastar(): boolean {
    const ahora = this.reloj();
    const sube = ((ahora - this.ultimo) / 1000) * this.recargaPorSeg;
    this.fichas = Math.min(this.max, this.fichas + sube);
    this.ultimo = ahora;
    if (this.fichas < 1) return false;
    this.fichas -= 1;
    return true;
  }
}

export class Interruptor {
  estado: EstadoInterruptor = 'cerrado';
  private fallos = 0;
  private abiertoDesde = 0;
  private umbral: number;
  private enfriamientoMs: number;
  private reloj: () => number;
  constructor(umbral = 5, enfriamientoMs = 5_000, reloj: () => number = Date.now) {
    this.umbral = umbral;
    this.enfriamientoMs = enfriamientoMs;
    this.reloj = reloj;
  }

  // ¿Se puede llamar? En semiabierto pasa una sola prueba.
  permitir(): boolean {
    if (this.estado === 'cerrado') return true;
    const enfriado = this.reloj() - this.abiertoDesde >= this.enfriamientoMs;
    if (this.estado === 'abierto' && enfriado) {
      this.estado = 'semiabierto';
      return true;
    }
    return false;
  }
  acierto() {
    this.fallos = 0;
    this.estado = 'cerrado';
  }
  fallo() {
    this.fallos += 1;
    if (this.estado === 'semiabierto' || this.fallos >= this.umbral) {
      this.estado = 'abierto';
      this.abiertoDesde = this.reloj();
    }
  }
}

export class InterruptorAbierto extends Error {}
export class SinPresupuesto extends Error {}

export type Opciones = {
  reintentos?: number;
  timeoutMs?: number;
  presupuesto?: Presupuesto;
  interruptor?: Interruptor;
  dormir?: (ms: number) => Promise<void>;
  azar?: () => number;
  llamar?: (url: string, timeoutMs: number) => Promise<Response>;
};

const dormirDeVerdad = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const llamarDeVerdad = (url: string, timeoutMs: number) => fetch(url, { signal: AbortSignal.timeout(timeoutMs) });

export async function pedir(
  url: string,
  {
    reintentos = 3,
    timeoutMs = 800,
    presupuesto,
    interruptor,
    dormir = dormirDeVerdad,
    azar = Math.random,
    llamar = llamarDeVerdad,
  }: Opciones = {},
): Promise<{ res: Response; intentos: number }> {
  for (let i = 0; ; i++) {
    if (interruptor && !interruptor.permitir()) {
      throw new InterruptorAbierto('interruptor abierto');
    }
    try {
      const res = await llamar(url, timeoutMs);
      if (res.status < 500) {
        interruptor?.acierto();
        return { res, intentos: i + 1 }; // un 4xx no se reintenta
      }
      interruptor?.fallo();
      if (i >= reintentos) return { res, intentos: i + 1 };
    } catch (err) {
      interruptor?.fallo();
      if (i >= reintentos) throw err;
    }
    if (presupuesto && !presupuesto.gastar()) {
      throw new SinPresupuesto('sin presupuesto de reintentos');
    }
    // Hasta 100 ms por 2^i (tope 2 s), con azar entero
    await dormir(azar() * Math.min(2_000, 100 * 2 ** i));
  }
}
