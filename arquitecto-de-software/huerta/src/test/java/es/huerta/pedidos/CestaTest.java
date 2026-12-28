package es.huerta.pedidos;

import static org.junit.jupiter.api.Assertions.*;

import es.huerta.comun.*;
import es.huerta.pedidos.dominio.*;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CestaTest {
    static final Instant JUEVES_20H = Instant.parse("2027-01-14T19:00:00Z");
    static final Instant ANTES = JUEVES_20H.minusSeconds(1);
    static final Producto TOMATE = new Producto("tomate", new Dinero(320));
    static final Producto PATATA = new Producto("patata", new Dinero(110));

    final Cesta cesta = new Cesta(UUID.randomUUID(), 7, JUEVES_20H);

    @Test void suma_peso_y_dinero() {
        cesta.poner(TOMATE, Kilos.de(1.5), ANTES);
        cesta.poner(PATATA, Kilos.de(3), ANTES);
        cesta.poner(TOMATE, Kilos.de(0.5), ANTES);
        assertEquals(Kilos.de(5), cesta.peso());
        assertEquals("9,70 €", cesta.total().toString());
    }

    @Test void no_pasa_de_doce_kilos_y_se_queda_como_estaba() {
        cesta.poner(PATATA, Kilos.de(11), ANTES);
        assertThrows(NoSePuede.class, () -> cesta.poner(TOMATE, Kilos.de(1.1), ANTES));
        assertEquals(Kilos.de(11), cesta.peso());
    }

    @Test void a_las_ocho_en_punto_ya_no() {
        assertThrows(NoSePuede.class, () -> cesta.poner(TOMATE, Kilos.de(1), JUEVES_20H));
    }

    @Test void cerrar_dos_veces_cuenta_un_solo_hecho() {
        cesta.poner(TOMATE, Kilos.de(1), ANTES);
        cesta.cerrar(JUEVES_20H);
        cesta.cerrar(JUEVES_20H);
        assertEquals(1, cesta.sacarHechos().size());
    }

    @Test void una_vacia_no_se_cierra() {
        assertThrows(NoSePuede.class, () -> cesta.cerrar(JUEVES_20H));
    }

    @Test void no_hay_kilos_negativos() {
        assertThrows(IllegalArgumentException.class, () -> Kilos.de(-1));
    }
}
