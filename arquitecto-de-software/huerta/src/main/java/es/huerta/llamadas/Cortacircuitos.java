package es.huerta.llamadas;

import java.time.*;
import java.util.function.Supplier;

public final class Cortacircuitos {
    public static final class Abierto extends RuntimeException {}

    private final int tope;
    private final Duration descanso;
    private final Clock reloj;
    private int seguidos;
    private Instant hasta = Instant.MIN;

    public Cortacircuitos(int tope, Duration descanso, Clock reloj) {
        this.tope = tope; this.descanso = descanso; this.reloj = reloj;
    }

    public <T> T llamar(Supplier<T> que) {
        dejarPasar();
        try {
            T r = que.get();
            apuntar(true);
            return r;
        } catch (Fallo e) {
            apuntar(false);
            throw e;
        }
    }

    private synchronized void dejarPasar() {
        if (reloj.instant().isBefore(hasta)) throw new Abierto();
        if (seguidos >= tope) hasta = reloj.instant().plus(descanso);   // pasa uno a probar; los demás esperan
    }

    private synchronized void apuntar(boolean bien) {
        if (bien) { seguidos = 0; hasta = Instant.MIN; }
        else if (++seguidos >= tope) hasta = reloj.instant().plus(descanso);
    }
}
