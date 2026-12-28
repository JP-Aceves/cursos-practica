package es.huerta.mensajes;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.*;
import java.time.Instant;
import java.util.UUID;

/** El sobre de CloudEvents 1.0, con un campo nuestro: correlacion. */
public record Mensaje(String specversion, UUID id, String source, String type, String subject,
                      String time, String datacontenttype, String correlacion, JsonNode data) {
    static final ObjectMapper JSON = new ObjectMapper()
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);     // lo que no conozco, lo salto

    public static Mensaje de(String origen, String tipo, String sobre, String correlacion, Object datos) {
        return new Mensaje("1.0", UUID.randomUUID(), origen, tipo, sobre, Instant.now().toString(),
                           "application/json", correlacion, JSON.valueToTree(datos));
    }
    public String texto() {
        try { return JSON.writeValueAsString(this); } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }
    public static Mensaje leer(String texto) {
        try { return JSON.readValue(texto, Mensaje.class); } catch (JsonProcessingException e) { throw new IllegalArgumentException(e); }
    }
}
