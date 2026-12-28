package es.huerta.cobros.dominio;

import es.huerta.comun.Dinero;

public record Recibo(String id, int hogar, Estado estado, Dinero importe) {
    public enum Estado { PENDIENTE, COBRADO, DEVUELTO }
}
