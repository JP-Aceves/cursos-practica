package es.huerta.envio;

import java.util.Map;

public final class Envio {
    public interface Tarifa { int coste(int total, int gramos); }

    private static final Map<String, Tarifa> TARIFAS = Map.of(
        "casa",   (total, gramos) -> total < 4000 ? 390 : 0,
        "sierra", (total, gramos) -> 650 + 40 * (gramos / 1000),
        "punto",  (total, gramos) -> 0);

    public static int coste(String entrega, int total, int gramos) {
        var tarifa = TARIFAS.get(entrega);
        if (tarifa == null) throw new IllegalArgumentException(entrega);
        return tarifa.coste(total, gramos);
    }
}
