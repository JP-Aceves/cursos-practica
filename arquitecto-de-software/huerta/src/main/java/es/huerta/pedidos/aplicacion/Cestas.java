package es.huerta.pedidos.aplicacion;

import es.huerta.pedidos.dominio.Cesta;
import java.util.UUID;

/** Un puerto: lo que el caso de uso necesita, dicho por el caso de uso. */
public interface Cestas {
    Cesta de(UUID id);
    void guardar(Cesta cesta);          // lanza HaCambiado si alguien se adelantó

    class HaCambiado extends RuntimeException {}
}
