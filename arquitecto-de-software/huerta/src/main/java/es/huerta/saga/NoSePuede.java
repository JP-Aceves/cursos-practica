package es.huerta.saga;

public class NoSePuede extends RuntimeException {
    public NoSePuede(String porQue) { super(porQue); }
}
