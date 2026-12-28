package es.huerta.medidas;

import es.huerta.comun.Base;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/** Cuarenta hogares tocan su cesta a la vez. ¿Una fila para toda la semana, o una por cesta? */
public final class AgregadoGrande {
    static final int HOGARES = 40, CAMBIOS = 5;

    public static void main(String[] a) throws Exception {
        Base.ejecutar("""
            drop table if exists fila;
            create table fila (id int primary key, cambios int not null, version int not null);
            insert into fila select n, 0, 1 from generate_series(0, 40) n""");
        medir("Toda la semana", hogar -> 0);
        medir("Una por cesta ", hogar -> hogar);
    }

    static void medir(String nombre, java.util.function.IntUnaryOperator fila) throws Exception {
        var choques = new AtomicInteger();
        var empieza = System.nanoTime();
        try (var hilos = Executors.newFixedThreadPool(HOGARES)) {
            for (int h = 1; h <= HOGARES; h++) {
                int id = fila.applyAsInt(h);
                hilos.submit(() -> {
                    try (var db = Base.abrir()) {
                        for (int c = 0; c < CAMBIOS; c++) while (!cambiar(db, id)) choques.incrementAndGet();
                    }
                    return null;
                });
            }
        }
        System.out.printf("%s  %4d cambios, %4d choques, %5d ms%n", nombre, HOGARES * CAMBIOS, choques.get(),
            (System.nanoTime() - empieza) / 1_000_000);
    }

    static boolean cambiar(java.sql.Connection db, int id) throws Exception {
        int version;
        try (var s = db.createStatement(); var f = s.executeQuery("select version from fila where id = " + id)) {
            f.next(); version = f.getInt(1);
        }
        Thread.sleep(5);                                     // lo que tarda en decidir
        try (var s = db.prepareStatement(
                "update fila set cambios = cambios + 1, version = version + 1 where id = ? and version = ?")) {
            s.setInt(1, id); s.setInt(2, version);
            return s.executeUpdate() == 1;
        }
    }
}
