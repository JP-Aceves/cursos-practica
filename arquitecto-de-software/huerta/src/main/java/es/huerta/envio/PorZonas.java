package es.huerta.envio;

import java.util.NavigableMap;

/** Cuando la tarifa trae sus propios datos, ya merece ser una clase. */
public record PorZonas(NavigableMap<Integer, Integer> tramos, int kilometros) implements Envio.Tarifa {
    @Override public int coste(int total, int gramos) {
        return tramos.floorEntry(kilometros).getValue() + (gramos > 10_000 ? 200 : 0);
    }
}
