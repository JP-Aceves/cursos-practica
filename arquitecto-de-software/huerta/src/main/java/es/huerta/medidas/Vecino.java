package es.huerta.medidas;

import es.huerta.casas.Turnos;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/** Diez plazas para todos. Una cooperativa pide un informe enorme y las demás solo quieren su cesta. */
public final class Vecino {
    public static void main(String[] a) throws Exception {
        medir("Solos          ", 0, 10);
        medir("Con el vecino  ", 60, 10);
        medir("Con turnos de 6", 60, 6);
    }

    static void medir(String nombre, int informes, int porCasa) throws Exception {
        var turnos = new Turnos(porCasa);
        var plazas = new Semaphore(10, true);
        var rechazos = new AtomicInteger();
        var ms = Collections.synchronizedList(new ArrayList<Double>());
        try (var hilos = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < informes; i++) hilos.submit(() -> {
                for (int v = 0; v < 8; v++) {
                    if (porCasa == 10) trabajo(plazas, 200);
                    else try { turnos.usar("grande", () -> trabajo(plazas, 200)); }
                         catch (Turnos.Lleno e) { rechazos.incrementAndGet(); Thread.sleep(200); }
                }
                return null;
            });
            for (int i = 0; i < 100; i++) {
                Thread.sleep(10);
                hilos.submit(() -> { long t = System.nanoTime(); trabajo(plazas, 10); return ms.add((System.nanoTime() - t) / 1e6); });
            }
        }
        Collections.sort(ms);
        System.out.printf("%s  cestas: p50 %4.0f ms, p99 %5.0f ms  informes rechazados: %d%n", nombre, ms.get(50), ms.get(98), rechazos.get());
    }
    static Object trabajo(Semaphore plazas, long ms) {
        try { plazas.acquire(); try { Thread.sleep(ms); } finally { plazas.release(); } } catch (InterruptedException e) { }
        return null;
    }
}
