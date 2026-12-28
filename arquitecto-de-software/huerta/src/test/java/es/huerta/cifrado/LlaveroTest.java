package es.huerta.cifrado;

import static org.junit.jupiter.api.Assertions.*;

import java.security.KeyException;
import javax.crypto.AEADBadTagException;
import org.junit.jupiter.api.*;

class LlaveroTest {
    final Llavero llavero;
    LlaveroTest() throws Exception { llavero = new Llavero(Llavero.nueva()); }

    @Test void ida_y_vuelta() throws Exception {
        assertEquals("Olmo 3, 2.º", llavero.abrir(7, llavero.cerrar(7, "Olmo 3, 2.º")));
    }
    @Test void un_byte_cambiado_se_nota() throws Exception {
        var s = llavero.cerrar(7, "Olmo 3"); s[s.length - 1] ^= 1;
        assertThrows(AEADBadTagException.class, () -> llavero.abrir(7, s));
    }
    @Test void olvidar_a_uno_no_toca_al_otro() throws Exception {
        var siete = llavero.cerrar(7, "Olmo 3"); var ocho = llavero.cerrar(8, "Fresno 1");
        llavero.olvidar(7);
        assertThrows(KeyException.class, () -> llavero.abrir(7, siete));
        assertEquals("Fresno 1", llavero.abrir(8, ocho));
    }
}
