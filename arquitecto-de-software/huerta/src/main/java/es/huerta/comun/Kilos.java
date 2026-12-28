package es.huerta.comun;

public record Kilos(int gramos) {
    public static final Kilos CERO = new Kilos(0);

    public Kilos {
        if (gramos < 0) throw new IllegalArgumentException("Peso negativo");
    }
    public static Kilos de(double kilos) { return new Kilos((int) Math.round(kilos * 1000)); }
    public Kilos mas(Kilos otro) { return new Kilos(gramos + otro.gramos); }
    public boolean pasaDe(Kilos tope) { return gramos > tope.gramos; }
    public Dinero a(Dinero porKilo) { return new Dinero(Math.round(porKilo.centimos() * gramos / 1000.0)); }
}
