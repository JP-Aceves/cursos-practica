package es.huerta.reparto;

import static org.junit.jupiter.api.Assertions.*;

import es.huerta.comun.Base;
import java.time.LocalTime;
import org.junit.jupiter.api.*;

class RepartoTest {
    final Direcciones direcciones = new Direcciones();

    @BeforeEach void vacia() throws Exception {
        Direcciones.crearTabla();
        Base.ejecutar("insert into direccion values (7, 'Olmo 3', '', 1)");
    }

    @Test void sin_version_un_cambio_se_pierde() throws Exception {
        var laFamilia = direcciones.leer(7);
        var quienReparte = direcciones.leer(7);
        direcciones.guardarPisando(laFamilia.conCalle("Fresno 12"));
        direcciones.guardarPisando(quienReparte.conNota("dejar en el portal"));
        assertEquals("Olmo 3", direcciones.leer(7).calle());       // la mudanza ha desaparecido
    }

    @Test void con_version_el_segundo_se_entera() throws Exception {
        var laFamilia = direcciones.leer(7);
        var quienReparte = direcciones.leer(7);
        direcciones.guardar(laFamilia.conCalle("Fresno 12"));
        assertThrows(Direcciones.HanCambiado.class,
            () -> direcciones.guardar(quienReparte.conNota("dejar en el portal")));

        direcciones.guardar(direcciones.leer(7).conNota("dejar en el portal"));   // relee y repite
        var queda = direcciones.leer(7);
        assertEquals("Fresno 12", queda.calle());
        assertEquals("dejar en el portal", queda.nota());
    }

    @Test void cada_estado_dice_lo_suyo() {
        assertEquals("Entregada a las 10:30 a la vecina",
            Parada.texto(new Parada.Entregada(LocalTime.of(10, 30), "la vecina")));
        assertEquals("Se intenta mañana: nadie en casa", Parada.texto(new Parada.Fallida("nadie en casa", 1)));
        assertEquals("Vuelve al almacén: nadie en casa", Parada.texto(new Parada.Fallida("nadie en casa", 2)));
    }
}
