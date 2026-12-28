package es.huerta.salidas;

import static es.huerta.salidas.Canario.Veredicto.*;
import static org.junit.jupiter.api.Assertions.*;

import es.huerta.salidas.Canario.Cuenta;
import org.junit.jupiter.api.Test;

class CanarioTest {
    final Canario canario = new Canario(1000, 0.002);
    final Cuenta vieja = new Cuenta(19_000, 19, 180);

    @Test void con_pocas_peticiones_se_espera() { assertEquals(ESPERA, canario.mirar(vieja, new Cuenta(200, 1, 170))); }
    @Test void igual_que_la_vieja_sigue() { assertEquals(SIGUE, canario.mirar(vieja, new Cuenta(1000, 2, 190))); }
    @Test void si_falla_mucho_no_se_espera_a_tener_mil() { assertEquals(PARA, canario.mirar(vieja, new Cuenta(200, 12, 170))); }
    @Test void sin_fallar_pero_mas_lenta_se_para() { assertEquals(PARA, canario.mirar(vieja, new Cuenta(1000, 1, 260))); }
}
