package es.huerta.reparto;

public record Direccion(int hogar, String calle, String nota, int version) {
    public Direccion conCalle(String nueva) { return new Direccion(hogar, nueva, nota, version); }
    public Direccion conNota(String nueva) { return new Direccion(hogar, calle, nueva, version); }
}
