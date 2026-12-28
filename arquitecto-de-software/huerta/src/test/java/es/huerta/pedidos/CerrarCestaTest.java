package es.huerta.pedidos;

import static es.huerta.pedidos.CestaTest.*;
import static org.junit.jupiter.api.Assertions.*;

import es.huerta.almacen.aplicacion.ApartarCosecha;
import es.huerta.almacen.dominio.Cosecha;
import es.huerta.comun.Kilos;
import es.huerta.pedidos.adaptadores.*;
import es.huerta.pedidos.aplicacion.*;
import es.huerta.pedidos.dominio.Cesta;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CerrarCestaTest {
    static final Clock RELOJ = Clock.fixed(ANTES, ZoneOffset.UTC);

    static Cestas cestas(String cual) throws Exception {
        if (cual.equals("memoria")) return new CestasEnMemoria();
        CestasSql.crearTablas();
        return new CestasSql();
    }

    @ParameterizedTest @ValueSource(strings = {"memoria", "postgres"})
    void lo_mismo_en_memoria_que_en_la_base(String cual) throws Exception {
        var cestas = cestas(cual);
        var id = UUID.randomUUID();
        cestas.guardar(new Cesta(id, 7, JUEVES_20H));
        new PonerEnCesta(cestas, RELOJ).ejecutar(id, TOMATE, Kilos.de(2));

        var almacen = new ApartarCosecha(new Cosecha(Map.of("tomate", 1500)));
        new CerrarCesta(cestas, almacen::alCerrar, RELOJ).ejecutar(id);

        assertTrue(cestas.de(id).cerrada());
        assertEquals(Map.of("tomate", 500), almacen.faltas().get(id));
    }

    @ParameterizedTest @ValueSource(strings = {"memoria", "postgres"})
    void dos_a_la_vez_y_el_segundo_se_entera(String cual) throws Exception {
        var cestas = cestas(cual);
        var id = UUID.randomUUID();
        cestas.guardar(new Cesta(id, 7, JUEVES_20H));
        var una = cestas.de(id);
        var otra = cestas.de(id);
        una.poner(PATATA, Kilos.de(8), ANTES);
        otra.poner(TOMATE, Kilos.de(8), ANTES);
        cestas.guardar(una);
        assertThrows(Cestas.HaCambiado.class, () -> cestas.guardar(otra));
        assertEquals(Kilos.de(8), cestas.de(id).peso());         // nunca 16
    }
}
