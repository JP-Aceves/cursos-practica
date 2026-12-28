package es.huerta.avisos;

import java.util.List;

public final class Recordatorio {
    private final Avisador avisador;

    public Recordatorio(Avisador avisador) { this.avisador = avisador; }

    public int recordarCierre(List<String> moviles) {
        moviles.forEach(m -> avisador.enviar(m, "Tu cesta se cierra hoy a las 20:00"));
        return moviles.size();
    }
}
