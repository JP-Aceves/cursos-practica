package es.huerta.envio;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

class EnvioTest {
    @Test void lo_nuevo_da_lo_mismo_que_lo_viejo() {
        for (var entrega : List.of("casa", "sierra", "punto"))
            for (int total = 0; total <= 6000; total += 500)
                for (int gramos = 0; gramos <= 12_000; gramos += 750)
                    assertEquals(EnvioAntes.coste(entrega, total, gramos),
                                 Envio.coste(entrega, total, gramos));
    }

    @Test void una_entrega_que_no_existe_se_queja() {
        assertThrows(IllegalArgumentException.class, () -> Envio.coste("dron", 0, 0));
    }

    @Test void la_tarifa_por_zonas_lleva_sus_datos() {
        var tramos = new TreeMap<>(java.util.Map.of(0, 390, 20, 550, 60, 900));
        assertEquals(390, new PorZonas(tramos, 5).coste(3000, 4000));
        assertEquals(750, new PorZonas(tramos, 25).coste(3000, 11_000));
    }
}
