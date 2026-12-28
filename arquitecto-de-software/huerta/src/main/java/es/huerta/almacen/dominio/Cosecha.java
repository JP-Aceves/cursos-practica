package es.huerta.almacen.dominio;

import java.util.Map;
import java.util.TreeMap;

/** Lo que hay de cada producto esta semana, en gramos. */
public final class Cosecha {
    private final Map<String, Integer> quedan;

    public Cosecha(Map<String, Integer> quedan) { this.quedan = new TreeMap<>(quedan); }

    /** Aparta lo que puede y devuelve lo que falta. */
    public Map<String, Integer> apartar(Map<String, Integer> pedido) {
        var faltan = new TreeMap<String, Integer>();
        pedido.forEach((producto, gramos) -> {
            int hay = quedan.getOrDefault(producto, 0);
            quedan.put(producto, Math.max(0, hay - gramos));
            if (hay < gramos) faltan.put(producto, gramos - hay);
        });
        return faltan;
    }

    public int quedan(String producto) { return quedan.getOrDefault(producto, 0); }
}
