package es.huerta.llamadas;

import static org.junit.jupiter.api.Assertions.*;

import java.time.*;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;

class LlamadasTest {
    static final Supplier<String> ROTO = () -> { throw new Fallo("503"); };

    static class Reloj extends Clock {
        Instant ahora = Instant.EPOCH;
        @Override public Instant instant() { return ahora; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId z) { return this; }
    }

    @Test void se_abre_descansa_prueba_y_se_cierra() {
        var reloj = new Reloj();
        var corta = new Cortacircuitos(3, Duration.ofSeconds(30), reloj);
        for (int i = 0; i < 3; i++) assertThrows(Fallo.class, () -> corta.llamar(ROTO));
        assertThrows(Cortacircuitos.Abierto.class, () -> corta.llamar(() -> "ni lo intenta"));

        reloj.ahora = reloj.ahora.plusSeconds(31);
        assertThrows(Fallo.class, () -> corta.llamar(ROTO));                              // uno prueba, y mal
        assertThrows(Cortacircuitos.Abierto.class, () -> corta.llamar(() -> "sigue abierto"));

        reloj.ahora = reloj.ahora.plusSeconds(31);
        assertEquals("ya va", corta.llamar(() -> "ya va"));
        assertEquals("ya va", corta.llamar(() -> "ya va"));
    }

    @Test void repite_hasta_que_sale() {
        var van = new AtomicInteger();
        var r = new Reintentos(3, 1, new Presupuesto(10)).llamar(() -> {
            if (van.incrementAndGet() < 3) throw new Fallo("503");
            return "bien";
        });
        assertEquals("bien", r);
        assertEquals(3, van.get());
    }

    @Test void diez_a_la_vez_con_la_misma_clave_cobran_una_vez() throws Exception {
        UnaSolaVez.crearTabla();
        var clave = UUID.randomUUID();
        var cobros = new AtomicInteger();
        try (var hilos = Executors.newFixedThreadPool(10)) {
            var todas = new java.util.ArrayList<Future<String>>();
            for (int i = 0; i < 10; i++) todas.add(hilos.submit(() ->
                new UnaSolaVez().ejecutar(clave, "cesta 7: 23,40 €", db -> "cobro " + cobros.incrementAndGet())));
            for (var f : todas) assertEquals("cobro 1", f.get());
        }
        assertEquals(1, cobros.get());
        assertThrows(UnaSolaVez.OtraPeticion.class, () -> new UnaSolaVez().ejecutar(clave, "cesta 7: 99 €", db -> "no"));
    }
}
