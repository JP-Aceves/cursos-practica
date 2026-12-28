package es.huerta.medidas;

import es.huerta.llamadas.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

/** Tres capas que reintentan. ¿Cuántas llamadas llegan al fondo si el fondo está caído? */
public final class Tormenta {
    static final int PETICIONES = 1000;

    public static void main(String[] a) {
        medir("Sin repetir              ", 1, 1, 1e9);
        medir("Tres intentos, una capa  ", 1, 3, 1e9);
        medir("Tres intentos, tres capas", 3, 3, 1e9);
        medir("Una capa, con presupuesto", 1, 3, 10);
    }

    static void medir(String nombre, int capas, int intentos, double fichas) {
        var alFondo = new AtomicInteger();
        Supplier<String> llamada = () -> { alFondo.incrementAndGet(); throw new Fallo("caído"); };
        for (int c = 0; c < capas; c++) {
            var dentro = llamada;
            var capa = new Reintentos(intentos, 0, new Presupuesto(fichas));
            llamada = () -> capa.llamar(dentro);
        }
        for (int i = 0; i < PETICIONES; i++) try { llamada.get(); } catch (Fallo e) { /* ya se sabe */ }
        System.out.printf("%s  %,6d llamadas al fondo%n", nombre, alFondo.get());
    }
}
