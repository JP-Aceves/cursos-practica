package es.huerta.avisos;

import java.util.function.Consumer;

public record ConRegistro(Avisador dentro, Consumer<String> apuntar) implements Avisador {
    @Override public void enviar(String movil, String texto) {
        apuntar.accept("aviso a ***" + movil.substring(movil.length() - 3));   // el móvil entero, no
        dentro.enviar(movil, texto);
    }
}
