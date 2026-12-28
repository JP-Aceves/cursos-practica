package es.huerta.pedidos.dominio;

public class NoSePuede extends RuntimeException {
    public NoSePuede(String porQue) { super(porQue); }
}
