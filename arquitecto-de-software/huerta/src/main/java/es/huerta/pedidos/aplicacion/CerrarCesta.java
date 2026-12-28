package es.huerta.pedidos.aplicacion;

import es.huerta.pedidos.api.CestaCerrada;
import java.time.Clock;
import java.util.UUID;
import java.util.function.Consumer;

public final class CerrarCesta {
    private final Cestas cestas;
    private final Consumer<CestaCerrada> avisar;
    private final Clock reloj;

    public CerrarCesta(Cestas cestas, Consumer<CestaCerrada> avisar, Clock reloj) {
        this.cestas = cestas; this.avisar = avisar; this.reloj = reloj;
    }

    public void ejecutar(UUID id) {
        var cesta = cestas.de(id);
        cesta.cerrar(reloj.instant());         // decide el dominio
        cestas.guardar(cesta);
        cesta.sacarHechos().forEach(avisar);   // después de guardar
    }
}
