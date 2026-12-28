package es.huerta.saldo;

/** Lo que le pasa al monedero de un hogar. Hechos, en pasado. */
public sealed interface Apunte {
    record Ingresado(long centimos, String porQue) implements Apunte {}
    record Gastado(long centimos, String cesta) implements Apunte {}
}
