package es.huerta.casas;

import java.util.Map;

/** Qué cooperativa vive en qué copia del sistema. Las grandes, en la suya. */
public record Mapa(Map<String, String> propias, java.util.List<String> comunes) {
    public String copiaDe(String casa) {
        var propia = propias.get(casa);
        return propia != null ? propia : comunes.get(Math.floorMod(casa.hashCode(), comunes.size()));
    }
}
