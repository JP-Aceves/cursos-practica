package es.huerta.saldo;

import java.util.List;

public record Monedero(long centimos, int version) {
    public static Monedero desde(List<Apunte> historia) {
        var m = new Monedero(0, 0);
        for (var a : historia) m = m.con(a);
        return m;
    }

    Monedero con(Apunte a) {
        return switch (a) {
            case Apunte.Ingresado(var c, var porQue) -> new Monedero(centimos + c, version + 1);
            case Apunte.Gastado(var c, var cesta) -> new Monedero(centimos - c, version + 1);
        };
    }

    public Apunte gastar(long c, String cesta) {
        if (c > centimos) throw new IllegalStateException("No llega: quedan " + centimos);
        return new Apunte.Gastado(c, cesta);
    }
}
