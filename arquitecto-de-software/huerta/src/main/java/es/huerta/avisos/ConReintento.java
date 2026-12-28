package es.huerta.avisos;

public record ConReintento(Avisador dentro, int veces) implements Avisador {
    @Override public void enviar(String movil, String texto) {
        for (int i = 1; ; i++) {
            try {
                dentro.enviar(movil, texto);
                return;
            } catch (SinRed e) {
                if (i == veces) throw e;
            }
        }
    }
}
