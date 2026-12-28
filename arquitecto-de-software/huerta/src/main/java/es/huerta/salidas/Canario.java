package es.huerta.salidas;

/** Compara la versión nueva con la que ya está. No con un número inventado. */
public record Canario(int minimo, double margen) {
    public enum Veredicto { ESPERA, SIGUE, PARA }
    public record Cuenta(int peticiones, int fallos, double p99) {
        double tasa() { return peticiones == 0 ? 0 : (double) fallos / peticiones; }
    }

    public Veredicto mirar(Cuenta vieja, Cuenta nueva) {
        if (nueva.fallos() >= 10 && nueva.tasa() > 3 * vieja.tasa() + margen) return Veredicto.PARA;   // no hace falta más
        if (nueva.peticiones() < minimo) return Veredicto.ESPERA;
        boolean peor = nueva.tasa() > vieja.tasa() + margen || nueva.p99() > vieja.p99() * 1.2;
        return peor ? Veredicto.PARA : Veredicto.SIGUE;
    }
}
