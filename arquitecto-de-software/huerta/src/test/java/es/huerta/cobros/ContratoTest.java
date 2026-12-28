package es.huerta.cobros;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.*;
import es.huerta.cobros.adaptadores.*;
import java.io.File;
import java.net.URI;
import java.net.http.*;
import java.util.*;
import org.junit.jupiter.api.*;

class ContratoTest {
    static HttpResponse<String> pedir(URI donde) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(donde).build(), HttpResponse.BodyHandlers.ofString());
    }

    /** Cobros comprueba lo que Reparto dice que usa. Lo demás no le importa a nadie. */
    static List<String> incumple(JsonNode contrato, URI base) throws Exception {
        var mal = new ArrayList<String>();
        for (var caso : contrato.get("casos")) {
            var r = pedir(base.resolve(caso.get("pide").asText()));
            if (r.statusCode() != caso.get("estado").asInt()) mal.add(caso.get("dado") + ": " + r.statusCode());
            var da = new ObjectMapper().readTree(r.body());
            caso.get("necesita").properties().forEach(c -> {
                if (!c.getValue().equals(da.get(c.getKey()))) mal.add("falta o cambia " + c.getKey());
            });
        }
        return mal;
    }

    @Test void cobros_cumple_con_reparto() throws Exception {
        var contrato = new ObjectMapper().readTree(new File("contratos/reparto-cobros.json"));
        var recibo = DesdeVega.recibo("RC;000123;HOG0007;P;0002340");
        var servidor = CobrosHttp.abrir(id -> id.equals("000123") ? recibo : null);
        try {
            var base = URI.create("http://localhost:" + servidor.getAddress().getPort());
            assertEquals(List.of(), incumple(contrato, base));

            ((com.fasterxml.jackson.databind.node.ObjectNode) contrato.at("/casos/0/necesita")).put("telefono", "600");
            assertEquals(List.of("falta o cambia telefono"), incumple(contrato, base));
        } finally { servidor.stop(0); }
    }

    @Test void vega_se_queda_en_la_puerta() {
        var r = DesdeVega.recibo("RC;000124;HOG0011;E;0000990");
        assertEquals("PENDIENTE 9,90 €", r.estado() + " " + r.importe());
        assertThrows(IllegalArgumentException.class, () -> DesdeVega.recibo("RC;1;HOG0011;Z;1"));
    }
}
