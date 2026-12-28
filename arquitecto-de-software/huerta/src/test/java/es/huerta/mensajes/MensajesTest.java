package es.huerta.mensajes;

import static org.junit.jupiter.api.Assertions.*;

import es.huerta.comun.Base;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.*;

class MensajesTest {
    static Mensaje uno() { return Mensaje.de("/huerta/pedidos", "es.huerta.cesta.cerrada.v1", "cesta/7", "c-7", Map.of("hogar", 7)); }

    @BeforeEach void tablas() throws Exception {
        Salida.crearTabla(); Entrada.crearTabla();
        Base.ejecutar("drop table if exists apartado; create table apartado (hogar int)");
    }

    static int filas(String tabla) throws Exception {
        return Base.transaccion(db -> { var f = db.createStatement().executeQuery("select count(*) from " + tabla); f.next(); return f.getInt(1); });
    }

    @Test void si_no_se_guarda_no_se_avisa() throws Exception {
        assertThrows(IllegalStateException.class, () -> Base.transaccion(db -> { Salida.dejar(db, uno()); throw new IllegalStateException("falla después"); }));
        assertEquals(0, filas("salida"));
    }

    @Test void lo_desconocido_se_salta() {
        var texto = uno().texto().replace("\"hogar\":7", "\"hogar\":7,\"regalo\":true").replaceFirst("\\{", "{\"nuevo\":1,");
        assertEquals(7, Mensaje.leer(texto).data().get("hogar").asInt());
    }

    @Test void de_punta_a_punta_con_el_cartero_muerto_a_mitad() throws Exception {
        try (var correo = new Correo()) {
            var cola = "prueba-" + UUID.randomUUID();
            correo.cola(cola);
            Base.transaccion(db -> { Salida.dejar(db, uno()); return null; });
            assertThrows(IllegalStateException.class, () -> Salida.llevar(10, m -> { correo.enviar(cola, m); throw new IllegalStateException("se muere aquí"); }));
            Salida.llevar(10, m -> correo.enviar(cola, m));                    // lo manda otra vez

            var llegan = new AtomicInteger(); var dos = new CountDownLatch(2);
            correo.escuchar(cola, texto -> {
                try {
                    Entrada.procesar("almacen", Mensaje.leer(texto), (db, m) -> { try (var s = db.createStatement()) { s.execute("insert into apartado values (7)"); } });
                } catch (java.sql.SQLException e) { throw new IllegalStateException(e); }
                llegan.incrementAndGet(); dos.countDown();
            });
            assertTrue(dos.await(10, TimeUnit.SECONDS));
            assertEquals(2, llegan.get());          // llegó dos veces
            assertEquals(1, filas("apartado"));     // se apartó una
            correo.borrar(cola);
        }
    }

    @Test void el_que_falla_siempre_se_aparta_y_no_tapa_a_los_demas() throws Exception {
        try (var correo = new Correo()) {
            var cola = "veneno-" + UUID.randomUUID();
            correo.cola(cola);
            var intentos = new AtomicInteger(); var bien = new CountDownLatch(2);
            for (var t : List.of("bueno", "malo", "bueno")) correo.enviar(cola, t);
            correo.escuchar(cola, t -> {
                if (t.equals("malo")) { intentos.incrementAndGet(); throw new IllegalStateException(); }
                bien.countDown();
            });
            assertTrue(bien.await(10, TimeUnit.SECONDS));
            for (int i = 0; i < 100 && correo.cuantos(cola + ".apartados") == 0; i++) Thread.sleep(100);
            assertEquals(1, correo.cuantos(cola + ".apartados"));
            System.out.println("intentos " + intentos.get());
            correo.borrar(cola);
        }
    }
}
