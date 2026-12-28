package es.huerta.permisos;

public record Quien(String id, String casa, Papel papel, int hogar) {
    public enum Papel { SOCIO, ALMACEN, GERENTE }
}
