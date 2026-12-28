package es.huerta.medidas;

import es.huerta.comun.Base;
import es.huerta.mensajes.*;
import java.util.*;

/** Mil cestas cerradas y un proceso que se muere una de cada cincuenta veces, en el peor momento. */
public final class EscrituraDoble {
    static final class SeMuere extends RuntimeException {}

    public static void main(String[] a) throws Exception {
        for (boolean conBuzon : new boolean[] {false, true}) {
            Base.ejecutar("drop table if exists cerrada; create table cerrada (n int primary key)");
            Salida.crearTabla();
            var azar = new Random(7);
            var recibidos = new ArrayList<UUID>();
            for (int n = 1; n <= 1000; n++) {
                int cesta = n;
                var m = Mensaje.de("/huerta/pedidos", "es.huerta.cesta.cerrada.v1", "cesta/" + n, "c-" + n, Map.of("cesta", n));
                Base.transaccion(db -> {
                    try (var s = db.createStatement()) { s.execute("insert into cerrada values (" + cesta + ")"); }
                    if (conBuzon) Salida.dejar(db, m);
                    return null;
                });
                try {
                    if (conBuzon) Salida.llevar(10, texto -> { recibidos.add(Mensaje.leer(texto).id()); quizas(azar); });
                    else { quizas(azar); recibidos.add(m.id()); }
                } catch (SeMuere e) { /* arranca otra vez y sigue */ }
            }
            if (conBuzon) while (Salida.llevar(100, texto -> recibidos.add(Mensaje.leer(texto).id())) > 0) ;
            int distintos = new HashSet<>(recibidos).size();
            System.out.printf("%s  %d cestas, %d avisos perdidos, %d repetidos%n",
                conBuzon ? "Con buzón de salida" : "Guardar y avisar   ", 1000, 1000 - distintos, recibidos.size() - distintos);
        }
    }
    static void quizas(Random azar) { if (azar.nextInt(50) == 0) throw new SeMuere(); }
}
