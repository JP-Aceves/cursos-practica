package es.huerta.lector;

import es.huerta.lector.Propuesta.*;
import es.huerta.permisos.*;
import es.huerta.permisos.Politica.*;
import java.util.Set;

/** Código corriente entre lo que el modelo propone y lo que pasa. */
public final class Guardian {
    public sealed interface Salida {
        record Hacer(int hogar, Propuesta que) implements Salida {}
        record Preguntar(String porQue) implements Salida {}
    }
    private final int estaSemana;
    private final Set<String> productos;
    public Guardian(int estaSemana, Set<String> productos) { this.estaSemana = estaSemana; this.productos = productos; }

    /** remitente sale de la sesión o del registro de socios. Nunca del texto del correo. */
    public Salida mirar(Quien remitente, Propuesta p) {
        var suya = new CestaDe(remitente.casa(), remitente.hogar());
        if (!Politica.puede(remitente, Accion.CAMBIAR, suya)) return new Salida.Preguntar("no puede cambiar cestas");
        return switch (p) {
            case Saltar s when s.semana() == estaSemana || s.semana() == estaSemana + 1 -> new Salida.Hacer(remitente.hogar(), s);
            case Saltar s -> new Salida.Preguntar("semana rara: " + s.semana());
            case Quitar q when productos.contains(q.producto()) -> new Salida.Hacer(remitente.hogar(), q);
            case Quitar q -> new Salida.Preguntar("no vendemos eso");
            case Persona x -> new Salida.Preguntar(x.porQue());
        };
    }
}
