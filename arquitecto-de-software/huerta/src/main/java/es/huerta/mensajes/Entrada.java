package es.huerta.mensajes;

import es.huerta.comun.Base;
import java.sql.*;

/** Apunta el mensaje y hace el trabajo en la misma transacción. Repetido, no hace nada. */
public final class Entrada {
    public interface Trabajo { void con(Connection db, Mensaje m) throws SQLException; }

    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists entrada;
            create table entrada (quien text, mensaje uuid, primary key (quien, mensaje))""");
    }

    public static boolean procesar(String quien, Mensaje m, Trabajo trabajo) throws SQLException {
        return Base.transaccion(db -> {
            try (var s = db.prepareStatement("insert into entrada values (?, ?) on conflict do nothing")) {
                s.setString(1, quien); s.setObject(2, m.id());
                if (s.executeUpdate() == 0) return false;
            }
            trabajo.con(db, m);
            return true;
        });
    }
}
