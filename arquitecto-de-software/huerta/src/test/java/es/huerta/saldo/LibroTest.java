package es.huerta.saldo;

import static org.junit.jupiter.api.Assertions.*;

import es.huerta.comun.Base;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.*;

class LibroTest {
    final Libro libro = new Libro();
    @BeforeEach void tabla() throws Exception { Libro.crearTabla(); }
    static Timestamp ahora() { return Timestamp.from(Instant.now().plusSeconds(5)); }

    @Test void el_saldo_sale_de_la_historia_y_se_puede_mirar_atras() throws Exception {
        libro.anadir(7, 0, new Apunte.Ingresado(2000, "caja devuelta"));
        Thread.sleep(20); var martes = Timestamp.from(Instant.now()); Thread.sleep(20);
        var m = Monedero.desde(libro.historia(7, ahora()));
        libro.anadir(7, m.version(), m.gastar(1500, "cesta 31"));

        assertEquals(500, Monedero.desde(libro.historia(7, ahora())).centimos());
        assertEquals(2000, Monedero.desde(libro.historia(7, martes)).centimos());     // cómo estaba el martes

        Libro.rehacerSaldos();
        assertEquals(500, (long) Base.transaccion(db -> { var f = db.createStatement().executeQuery("select centimos from saldo_actual where hogar = 7"); f.next(); return f.getLong(1); }));
    }

    @Test void dos_gastan_a_la_vez_y_solo_vale_uno() throws Exception {
        libro.anadir(7, 0, new Apunte.Ingresado(2000, "caja devuelta"));
        var una = Monedero.desde(libro.historia(7, ahora()));
        var otra = Monedero.desde(libro.historia(7, ahora()));
        libro.anadir(7, una.version(), una.gastar(1500, "cesta 31"));
        assertThrows(Libro.HaCambiado.class, () -> libro.anadir(7, otra.version(), otra.gastar(1500, "cesta 32")));
    }

    @Test void no_se_gasta_lo_que_no_hay() {
        assertThrows(IllegalStateException.class, () -> Monedero.desde(List.of(new Apunte.Ingresado(100, "x"))).gastar(101, "c"));
    }
}
