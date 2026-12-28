package es.huerta.permisos;

import es.huerta.permisos.Quien.Papel;

/** Toda decisión pasa por aquí. Lo que no está permitido está prohibido. */
public final class Politica {
    public enum Accion { VER, CAMBIAR, COBRAR }
    public record CestaDe(String casa, int hogar) {}

    public static boolean puede(Quien q, Accion a, CestaDe c) {
        if (!q.casa().equals(c.casa())) return false;                       // ni el gerente de al lado
        return switch (q.papel()) {
            case SOCIO -> a != Accion.COBRAR && q.hogar() == c.hogar();     // la suya
            case ALMACEN -> a == Accion.VER;
            case GERENTE -> true;
        };
    }
}
