package es.huerta.pedidos.adaptadores;

import es.huerta.pedidos.aplicacion.Cestas;
import es.huerta.pedidos.dominio.Cesta;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class CestasEnMemoria implements Cestas {
    private final Map<UUID, Cesta> todas = new ConcurrentHashMap<>();

    @Override public Cesta de(UUID id) {
        var c = todas.get(id);
        return new Cesta(c.id(), c.hogar(), c.cierre(), c.lineas(), c.cerrada(), c.version());
    }

    @Override public void guardar(Cesta c) {
        todas.compute(c.id(), (id, antes) -> {
            if ((antes == null ? 0 : antes.version()) != c.version()) throw new HaCambiado();
            return new Cesta(c.id(), c.hogar(), c.cierre(), c.lineas(), c.cerrada(), c.version() + 1);
        });
    }
}
