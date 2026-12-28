package es.huerta.pedidos.aplicacion;

import es.huerta.comun.Kilos;
import es.huerta.pedidos.dominio.Producto;
import java.time.Clock;
import java.util.UUID;

public final class PonerEnCesta {
    private final Cestas cestas;
    private final Clock reloj;

    public PonerEnCesta(Cestas cestas, Clock reloj) { this.cestas = cestas; this.reloj = reloj; }

    public void ejecutar(UUID id, Producto producto, Kilos kilos) {
        var cesta = cestas.de(id);
        cesta.poner(producto, kilos, reloj.instant());
        cestas.guardar(cesta);
    }
}
