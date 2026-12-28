package es.huerta.llamadas;

/** El de enfrente no ha contestado bien. Repetir puede servir. */
public class Fallo extends RuntimeException {
    public Fallo(String que) { super(que); }
}
