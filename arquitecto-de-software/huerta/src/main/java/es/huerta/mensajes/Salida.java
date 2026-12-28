package es.huerta.mensajes;

import es.huerta.comun.Base;
import java.sql.*;
import java.util.function.Consumer;

/** El buzón de salida: el mensaje se guarda con el cambio, y otro lo lleva. */
public final class Salida {
    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists salida;
            create table salida (n bigint generated always as identity primary key,
                                 mensaje text not null, enviado timestamptz)""");
    }

    /** Con la conexión de quien está guardando. Las dos cosas o ninguna. */
    public static void dejar(Connection db, Mensaje m) throws SQLException {
        try (var s = db.prepareStatement("insert into salida (mensaje) values (?)")) {
            s.setString(1, m.texto());
            s.executeUpdate();
        }
    }

    /** Lleva unos cuantos. Si se cae entre enviar y apuntar, la próxima vez los repite. */
    public static int llevar(int cuantos, Consumer<String> enviar) throws SQLException {
        return Base.transaccion(db -> {
            int van = 0;
            try (var s = db.prepareStatement("""
                     select n, mensaje from salida where enviado is null order by n
                      limit ? for update skip locked""");
                 var apunta = db.prepareStatement("update salida set enviado = now() where n = ?")) {
                s.setInt(1, cuantos);
                for (var f = s.executeQuery(); f.next(); van++) {
                    enviar.accept(f.getString("mensaje"));
                    apunta.setLong(1, f.getLong("n"));
                    apunta.executeUpdate();
                }
            }
            return van;
        });
    }
}
