package es.huerta.lector;

import com.fasterxml.jackson.databind.*;
import java.util.Set;

/** Lo único que puede salir del modelo: una de estas, con estos campos. */
public sealed interface Propuesta {
    record Saltar(int semana) implements Propuesta {}
    record Quitar(String producto) implements Propuesta {}
    record Persona(String porQue) implements Propuesta {}

    static Propuesta de(String texto) {
        try {
            var j = new ObjectMapper().readTree(texto);
            return switch (j.path("que").asText()) {
                case "saltar" -> new Saltar(j.required("semana").intValue());
                case "quitar" -> new Quitar(j.required("producto").asText());
                default -> new Persona("no lo entiendo");
            };
        } catch (Exception e) { return new Persona("no viene en el formato"); }
    }
}
