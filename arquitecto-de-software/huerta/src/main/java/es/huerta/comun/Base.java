package es.huerta.comun;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public final class Base {
    public interface Trabajo<T> { T con(Connection db) throws SQLException; }

    public static Connection abrir() throws SQLException {
        var donde = System.getenv().getOrDefault("BASE", "jdbc:postgresql://localhost:5432/huerta");
        return DriverManager.getConnection(donde, "huerta", "huerta");
    }

    /** Todo o nada. */
    public static <T> T transaccion(Trabajo<T> trabajo) throws SQLException {
        try (var db = abrir()) {
            db.setAutoCommit(false);
            try {
                T r = trabajo.con(db);
                db.commit();
                return r;
            } catch (SQLException | RuntimeException e) {
                db.rollback();
                throw e;
            }
        }
    }

    public static void ejecutar(String sql) throws SQLException {
        try (var db = abrir(); var s = db.createStatement()) { s.execute(sql); }
    }
}
