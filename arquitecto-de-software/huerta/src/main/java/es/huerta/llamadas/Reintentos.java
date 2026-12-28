package es.huerta.llamadas;

import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;

public record Reintentos(int intentos, long primeraEspera, Presupuesto presupuesto) {
    public <T> T llamar(Supplier<T> que) {
        for (int i = 1; ; i++) {
            try {
                T r = que.get();
                presupuesto.exito();
                return r;
            } catch (Fallo e) {
                if (i == intentos || !presupuesto.gastar()) throw e;
                dormir(ThreadLocalRandom.current().nextLong(1 + Math.min(2000, primeraEspera << i)));
            }
        }
    }

    private static void dormir(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}
