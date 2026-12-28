package es.huerta.llamadas;

/** Cada éxito devuelve una décima de ficha. Cada repetición gasta una entera. */
public final class Presupuesto {
    private final double maximo;
    private double fichas;

    public Presupuesto(double maximo) { this.maximo = maximo; this.fichas = maximo; }

    synchronized void exito() { fichas = Math.min(maximo, fichas + 0.1); }
    synchronized boolean gastar() {
        if (fichas < 1) return false;
        fichas--;
        return true;
    }
}
