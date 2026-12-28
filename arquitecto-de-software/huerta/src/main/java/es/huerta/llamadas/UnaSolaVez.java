package es.huerta.llamadas;

import es.huerta.comun.Base;
import java.sql.SQLException;
import java.util.UUID;

/** Guarda la primera respuesta de cada clave y la repite. */
public final class UnaSolaVez {
    public static final class OtraPeticion extends RuntimeException {}

    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists respuesta;
            create table respuesta (clave uuid primary key, peticion text not null, respuesta text)""");
    }

    public String ejecutar(UUID clave, String peticion, Base.Trabajo<String> trabajo) throws SQLException {
        return Base.transaccion(db -> {
            try (var s = db.prepareStatement("insert into respuesta values (?, ?, null) on conflict do nothing")) {
                s.setObject(1, clave); s.setString(2, peticion);
                if (s.executeUpdate() == 0) return laDeAntes(db, clave, peticion);
            }
            var r = trabajo.con(db);                 // en la misma transacción
            try (var s = db.prepareStatement("update respuesta set respuesta = ? where clave = ?")) {
                s.setString(1, r); s.setObject(2, clave);
                s.executeUpdate();
            }
            return r;
        });
    }

    private static String laDeAntes(java.sql.Connection db, UUID clave, String peticion) throws SQLException {
        try (var s = db.prepareStatement("select peticion, respuesta from respuesta where clave = ?")) {
            s.setObject(1, clave);
            var f = s.executeQuery();
            f.next();
            if (!f.getString(1).equals(peticion)) throw new OtraPeticion();
            return f.getString(2);
        }
    }
}
