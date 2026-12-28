package es.huerta.pedidos.dominio;

import es.huerta.comun.Dinero;
import es.huerta.comun.Kilos;
import es.huerta.pedidos.api.CestaCerrada;
import java.time.Instant;
import java.util.*;

public final class Cesta {
    static final Kilos TOPE = Kilos.de(12);

    private final UUID id;
    private final int hogar;
    private final Instant cierre;
    private final Map<Producto, Kilos> lineas;
    private boolean cerrada;
    private final int version;
    private final List<CestaCerrada> hechos = new ArrayList<>();

    public Cesta(UUID id, int hogar, Instant cierre) { this(id, hogar, cierre, Map.of(), false, 0); }

    public Cesta(UUID id, int hogar, Instant cierre, Map<Producto, Kilos> lineas, boolean cerrada, int version) {
        this.id = id; this.hogar = hogar; this.cierre = cierre;
        this.lineas = new LinkedHashMap<>(lineas); this.cerrada = cerrada; this.version = version;
    }

    public void poner(Producto producto, Kilos kilos, Instant ahora) {
        if (cerrada || !ahora.isBefore(cierre)) throw new NoSePuede("La cesta ya está cerrada");
        if (peso().mas(kilos).pasaDe(TOPE)) throw new NoSePuede("Una cesta no pasa de 12 kilos");
        lineas.merge(producto, kilos, Kilos::mas);
    }

    public void cerrar(Instant ahora) {
        if (cerrada) return;                               // cerrar dos veces no hace nada
        if (lineas.isEmpty()) throw new NoSePuede("Una cesta vacía no se cierra");
        cerrada = true;
        var gramos = new TreeMap<String, Integer>();
        lineas.forEach((p, k) -> gramos.put(p.nombre(), k.gramos()));
        hechos.add(new CestaCerrada(id, hogar, gramos, total().centimos(), ahora));
    }

    public Kilos peso() { return lineas.values().stream().reduce(Kilos.CERO, Kilos::mas); }

    public Dinero total() {
        return lineas.entrySet().stream().map(l -> l.getValue().a(l.getKey().porKilo())).reduce(Dinero.CERO, Dinero::mas);
    }

    public List<CestaCerrada> sacarHechos() { var x = List.copyOf(hechos); hechos.clear(); return x; }

    public UUID id() { return id; }
    public int hogar() { return hogar; }
    public Instant cierre() { return cierre; }
    public Map<Producto, Kilos> lineas() { return Collections.unmodifiableMap(lineas); }
    public boolean cerrada() { return cerrada; }
    public int version() { return version; }
}
