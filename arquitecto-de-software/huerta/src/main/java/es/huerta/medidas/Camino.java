package es.huerta.medidas;

import es.huerta.comun.Base;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/** El índice y la caché, medidos. */
public final class Camino {
    static final String CONSULTA = "select producto, sum(gramos) from historico where hogar = ? group by producto";
    static final AtomicInteger viajes = new AtomicInteger();

    public static void main(String[] a) throws Exception {
        Base.ejecutar("""
            drop table if exists historico;
            create table historico as
              select n as id, (n::bigint * 7919 % 12000)::int as hogar, 'producto ' || n % 60 as producto, 500 as gramos
                from generate_series(1, 3000000) n;
            analyze historico""");
        medir("Sin índice", 40);
        Base.ejecutar("create index on historico (hogar)");
        medir("Con índice", 400);

        estampida("Cien a la vez, sin turno", false);
        estampida("Cien a la vez, con turno", true);
    }

    static Map<String, Long> leer(int hogar) throws Exception {
        viajes.incrementAndGet();
        try (var db = Base.abrir(); var s = db.prepareStatement(CONSULTA)) {
            s.setInt(1, hogar);
            var r = new HashMap<String, Long>();
            for (var f = s.executeQuery(); f.next(); ) r.put(f.getString(1), f.getLong(2));
            return r;
        }
    }

    static void medir(String nombre, int veces) throws Exception {
        var ms = new double[veces];
        try (var db = Base.abrir(); var s = db.prepareStatement(CONSULTA)) {
            for (int i = 0; i < veces; i++) {
                s.setInt(1, i * 29 % 12000);
                long t = System.nanoTime();
                s.executeQuery().next();
                ms[i] = (System.nanoTime() - t) / 1e6;
            }
        }
        Arrays.sort(ms);
        System.out.printf(Locale.forLanguageTag("es"), "%s  media %.2f ms  p50 %.2f  p99 %.2f%n", nombre,
            Arrays.stream(ms).average().orElse(0), ms[veces / 2], ms[(int) (veces * 0.99)]);
    }

    static void estampida(String nombre, boolean conTurno) throws Exception {
        viajes.set(0);
        var cache = new ConcurrentHashMap<Integer, Map<String, Long>>();
        try (var hilos = Executors.newFixedThreadPool(80)) {
            var salida = new CountDownLatch(1);
            for (int i = 0; i < 100; i++) hilos.submit(() -> {
                salida.await();
                if (conTurno) return cache.computeIfAbsent(7, h -> { try { return leer(h); } catch (Exception e) { throw new RuntimeException(e); } });
                var hay = cache.get(7);
                if (hay == null) cache.put(7, hay = leer(7));
                return hay;
            });
            salida.countDown();
        }
        System.out.printf("%s  %d viajes a la base%n", nombre, viajes.get());
    }
}
