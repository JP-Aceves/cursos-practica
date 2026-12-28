package es.huerta.reparto;

import java.time.LocalTime;

public sealed interface Parada {
    record Pendiente() implements Parada {}
    record Entregada(LocalTime hora, String quien) implements Parada {}
    record Fallida(String motivo, int intentos) implements Parada {}

    static String texto(Parada p) {
        return switch (p) {
            case Pendiente x -> "Sale hoy";
            case Entregada(var hora, var quien) -> "Entregada a las " + hora + " a " + quien;
            case Fallida(var motivo, var n) when n >= 2 -> "Vuelve al almacén: " + motivo;
            case Fallida(var motivo, var n) -> "Se intenta mañana: " + motivo;
        };                                          // sin default: un estado nuevo no compila
    }
}
