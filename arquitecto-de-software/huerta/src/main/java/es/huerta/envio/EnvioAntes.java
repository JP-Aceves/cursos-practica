package es.huerta.envio;

/** Como estaba. Todo en céntimos y gramos. */
public final class EnvioAntes {
    public static int coste(String entrega, int total, int gramos) {
        if (entrega.equals("casa")) {
            return total < 4000 ? 390 : 0;
        } else if (entrega.equals("sierra")) {
            return 650 + 40 * (gramos / 1000);
        } else if (entrega.equals("punto")) {
            return 0;
        }
        throw new IllegalArgumentException(entrega);
    }
}
