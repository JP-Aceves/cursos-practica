package es.huerta.saga;

import es.huerta.comun.Base;
import java.sql.SQLException;
import java.util.*;

/** Un proceso con varios pasos. Apunta por dónde va, para seguir si se muere. */
public final class Saga {
    public interface Accion { void con(UUID proceso); }

    /** deshacer es nulo cuando ya no hay vuelta atrás: a partir de ahí solo se insiste. */
    public record Paso(String nombre, Accion hacer, Accion deshacer) {}

    private final List<Paso> pasos;
    public Saga(Paso... pasos) { this.pasos = List.of(pasos); }

    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists saga;
            create table saga (id uuid primary key, paso int not null, va text not null)""");
    }

    public String seguir(UUID id) throws SQLException {
        apuntar("insert into saga values (?, 0, 'adelante') on conflict do nothing", id);
        while (true) {
            var donde = leer(id);
            if (!List.of("adelante", "atras").contains(donde.va())) return donde.va();
            if (donde.va().equals("adelante")) adelante(id, donde.paso()); else atras(id, donde.paso());
        }
    }

    private void adelante(UUID id, int n) throws SQLException {
        if (n == pasos.size()) { apuntar("update saga set va = 'hecha' where id = ?", id); return; }
        try {
            pasos.get(n).hacer().con(id);
            apuntar("update saga set paso = paso + 1 where id = ?", id);
        } catch (NoSePuede e) {
            if (n > 0 && pasos.get(n - 1).deshacer() == null) throw e;        // pasado el punto: se insiste luego
            apuntar("update saga set va = 'atras' where id = ?", id);          // deshace también el que falló
        }
    }

    private void atras(UUID id, int n) throws SQLException {
        if (n < 0) { apuntar("update saga set va = 'deshecha' where id = ?", id); return; }
        if (pasos.get(n).deshacer() != null) pasos.get(n).deshacer().con(id);
        apuntar("update saga set paso = paso - 1 where id = ?", id);
    }

    private record Donde(int paso, String va) {}

    private static Donde leer(UUID id) throws SQLException {
        return Base.transaccion(db -> {
            try (var s = db.prepareStatement("select paso, va from saga where id = ?")) {
                s.setObject(1, id);
                var f = s.executeQuery(); f.next();
                return new Donde(f.getInt(1), f.getString(2));
            }
        });
    }
    private static void apuntar(String sql, UUID id) throws SQLException {
        Base.transaccion(db -> { try (var s = db.prepareStatement(sql)) { s.setObject(1, id); return s.executeUpdate(); } });
    }
}
