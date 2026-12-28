package es.huerta.comun;

public record Dinero(long centimos) {
    public static final Dinero CERO = new Dinero(0);

    public Dinero {
        if (centimos < 0) throw new IllegalArgumentException("Dinero negativo");
    }
    public Dinero mas(Dinero otro) { return new Dinero(centimos + otro.centimos); }

    @Override public String toString() { return "%d,%02d €".formatted(centimos / 100, centimos % 100); }
}
