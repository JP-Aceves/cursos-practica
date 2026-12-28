package es.huerta.casas;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class TurnosTest {
    @Test void cada_casa_tiene_lo_suyo() {
        var t = new Turnos(1);
        t.usar("grande", () -> {
            assertThrows(Turnos.Lleno.class, () -> t.usar("grande", () -> 1));    // la suya está ocupada
            assertEquals(1, t.<Integer>usar("vergel", () -> 1));                  // la de otra, no
            return null;
        });
        assertEquals(1, t.<Integer>usar("grande", () -> 1));                       // y se devuelve
    }
    @Test void la_grande_vive_sola() {
        var m = new Mapa(Map.of("grande", "copia-3"), List.of("copia-1", "copia-2"));
        assertEquals("copia-3", m.copiaDe("grande"));
        assertEquals(m.copiaDe("vergel"), m.copiaDe("vergel"));
        assertNotEquals("copia-3", m.copiaDe("vergel"));
    }
}
