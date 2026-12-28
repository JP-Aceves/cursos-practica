package es.huerta.almacen.aplicacion;

import es.huerta.almacen.dominio.Cosecha;
import es.huerta.pedidos.api.CestaCerrada;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

/** Almacén se entera de una cesta cerrada. No sabe nada más de Pedidos. */
public final class ApartarCosecha {
    private final Cosecha cosecha;
    private final Map<UUID, Map<String, Integer>> faltas = new TreeMap<>();

    public ApartarCosecha(Cosecha cosecha) { this.cosecha = cosecha; }

    public void alCerrar(CestaCerrada hecho) {
        var faltan = cosecha.apartar(hecho.gramos());
        if (!faltan.isEmpty()) faltas.put(hecho.id(), faltan);
    }

    public Map<UUID, Map<String, Integer>> faltas() { return Map.copyOf(faltas); }
}
