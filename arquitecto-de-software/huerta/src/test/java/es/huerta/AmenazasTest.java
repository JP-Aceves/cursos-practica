package es.huerta;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import java.io.File;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;

/** El modelo de amenazas no caduca en silencio. */
class AmenazasTest {
    static List<String> repasar(JsonNode modelo, LocalDate hoy) {
        var mal = new ArrayList<String>();
        var fronteras = new HashSet<String>(); modelo.get("fronteras").forEach(f -> fronteras.add(f.asText()));
        var sinMirar = new TreeSet<>(fronteras);
        for (var a : modelo.get("amenazas")) {
            var id = a.get("id").asText();
            if (!fronteras.contains(a.get("donde").asText())) mal.add(id + ": esa frontera no existe");
            sinMirar.remove(a.get("donde").asText());
            if (a.get("decision").asText().equals("evitar") && !existe(a.path("prueba").asText())) mal.add(id + ": no hay prueba que la vigile");
            if (a.get("decision").asText().equals("aceptar")) {
                if (!a.has("quien") || !a.has("por_que")) mal.add(id + ": aceptada sin nombre o sin motivo");
                if (!a.has("revisar") || !LocalDate.parse(a.get("revisar").asText()).isAfter(hoy)) mal.add(id + ": toca revisarla");
            }
        }
        sinMirar.forEach(f -> mal.add(f + ": frontera sin amenazas pensadas"));
        return mal;
    }
    static boolean existe(String prueba) {
        var p = prueba.split("#");
        try { Class.forName(p[0]).getDeclaredMethod(p[1]); return true; } catch (Exception | Error e) { return false; }
    }
    static JsonNode leer() throws Exception { return new ObjectMapper(new YAMLFactory()).readTree(new File("seguridad/modelo-amenazas.yaml")); }

    @Test void esta_al_dia() throws Exception { assertEquals(List.of(), repasar(leer(), LocalDate.of(2026, 12, 23))); }

    @Test void y_avisa_cuando_deja_de_estarlo() throws Exception {
        assertEquals(List.of("A7: toca revisarla"), repasar(leer(), LocalDate.of(2027, 6, 1)));
    }
}
