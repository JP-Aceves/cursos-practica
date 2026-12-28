package es.huerta.saga;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.*;

class SagaTest {
    final List<String> hecho = new ArrayList<>();
    String falla = "", muere = "";

    Saga.Accion hacer(String que) {
        return id -> {
            if (que.equals(muere)) { muere = ""; throw new Error("se apaga el servidor"); }
            if (que.equals(falla)) throw new NoSePuede(que);
            hecho.add(que);
        };
    }

    final Saga saga = new Saga(
        new Saga.Paso("apartar", hacer("apartar"), hacer("soltar")),
        new Saga.Paso("cobrar", hacer("cobrar"), null),               // cobrado: ya no hay vuelta atrás
        new Saga.Paso("repartir", hacer("repartir"), null));

    @BeforeEach void tabla() throws Exception { Saga.crearTabla(); }

    @Test void todo_bien() throws Exception {
        assertEquals("hecha", saga.seguir(UUID.randomUUID()));
        assertEquals(List.of("apartar", "cobrar", "repartir"), hecho);
    }

    @Test void si_no_cobra_suelta_lo_apartado() throws Exception {
        falla = "cobrar";
        assertEquals("deshecha", saga.seguir(UUID.randomUUID()));
        assertEquals(List.of("apartar", "soltar"), hecho);
    }

    @Test void si_falla_el_primero_tambien_se_deshace() throws Exception {
        falla = "apartar";
        assertEquals("deshecha", saga.seguir(UUID.randomUUID()));
        assertEquals(List.of("soltar"), hecho);      // soltar tiene que valer aunque no hubiera nada
    }

    @Test void se_apaga_a_mitad_y_sigue_donde_estaba() throws Exception {
        var id = UUID.randomUUID();
        muere = "repartir";
        assertThrows(Error.class, () -> saga.seguir(id));
        assertEquals("hecha", saga.seguir(id));
        assertEquals(List.of("apartar", "cobrar", "repartir"), hecho);   // no cobra dos veces
    }

    @Test void pasado_el_cobro_se_insiste() throws Exception {
        var id = UUID.randomUUID();
        falla = "repartir";
        assertThrows(NoSePuede.class, () -> saga.seguir(id));
        falla = "";
        assertEquals("hecha", saga.seguir(id));
        assertEquals(1, Collections.frequency(hecho, "cobrar"));
    }
}
