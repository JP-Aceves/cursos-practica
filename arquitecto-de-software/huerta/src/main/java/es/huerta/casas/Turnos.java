package es.huerta.casas;

import java.util.Map;
import java.util.concurrent.*;
import java.util.function.Supplier;

/** Cada cooperativa usa como mucho unas pocas plazas a la vez. */
public final class Turnos {
    public static final class Lleno extends RuntimeException {}

    private final int porCasa;
    private final Map<String, Semaphore> plazas = new ConcurrentHashMap<>();
    public Turnos(int porCasa) { this.porCasa = porCasa; }

    public <T> T usar(String casa, Supplier<T> que) {
        var s = plazas.computeIfAbsent(casa, c -> new Semaphore(porCasa));
        if (!s.tryAcquire()) throw new Lleno();             // 429: vuelve luego
        try { return que.get(); } finally { s.release(); }
    }
}
