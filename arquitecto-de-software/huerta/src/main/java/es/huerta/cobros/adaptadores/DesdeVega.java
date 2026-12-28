package es.huerta.cobros.adaptadores;

import es.huerta.cobros.dominio.Recibo;
import es.huerta.cobros.dominio.Recibo.Estado;
import es.huerta.comun.Dinero;

/** Solo traduce. Si aquí aparece una regla de negocio, está en el sitio equivocado. */
public final class DesdeVega {
    /** RC;000123;HOG0007;P;0002340 */
    public static Recibo recibo(String linea) {
        var c = linea.split(";");
        if (c.length != 5 || !c[0].equals("RC")) throw new IllegalArgumentException("No es un recibo de Vega");
        return new Recibo(c[1], Integer.parseInt(c[2].substring(3)), estado(c[3]), new Dinero(Long.parseLong(c[4])));
    }

    private static Estado estado(String letra) {
        return switch (letra) {
            case "A", "E" -> Estado.PENDIENTE;      // «abierto» y «emitido»: para nosotros, lo mismo
            case "P" -> Estado.COBRADO;
            case "X" -> Estado.DEVUELTO;
            default -> throw new IllegalArgumentException("Estado de Vega desconocido: " + letra);
        };
    }
}
