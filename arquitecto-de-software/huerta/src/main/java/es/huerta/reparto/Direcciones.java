package es.huerta.reparto;

import es.huerta.comun.Base;
import java.sql.SQLException;

public final class Direcciones {
    public static final class HanCambiado extends RuntimeException {}

    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists direccion;
            create table direccion (
              hogar int primary key, calle text not null, nota text not null, version int not null)""");
    }

    public Direccion leer(int hogar) throws SQLException {
        try (var db = Base.abrir(); var s = db.prepareStatement("select * from direccion where hogar = ?")) {
            s.setInt(1, hogar);
            var f = s.executeQuery();
            f.next();
            return new Direccion(hogar, f.getString("calle"), f.getString("nota"), f.getInt("version"));
        }
    }

    /** Gana el último. El otro ni se entera. */
    public void guardarPisando(Direccion d) throws SQLException {
        try (var db = Base.abrir();
             var s = db.prepareStatement("update direccion set calle = ?, nota = ? where hogar = ?")) {
            s.setString(1, d.calle()); s.setString(2, d.nota()); s.setInt(3, d.hogar());
            s.executeUpdate();
        }
    }

    /** Solo guarda si nadie ha tocado la fila desde que la leíste. */
    public void guardar(Direccion d) throws SQLException {
        try (var db = Base.abrir();
             var s = db.prepareStatement("""
                 update direccion set calle = ?, nota = ?, version = version + 1
                  where hogar = ? and version = ?""")) {
            s.setString(1, d.calle()); s.setString(2, d.nota());
            s.setInt(3, d.hogar()); s.setInt(4, d.version());
            if (s.executeUpdate() == 0) throw new HanCambiado();
        }
    }
}
