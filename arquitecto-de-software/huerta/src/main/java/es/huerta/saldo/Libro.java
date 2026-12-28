package es.huerta.saldo;

import com.fasterxml.jackson.databind.ObjectMapper;
import es.huerta.comun.Base;
import java.sql.*;
import java.util.*;

/** Solo se añade. Dos no pueden escribir el mismo renglón. */
public final class Libro {
    public static final class HaCambiado extends RuntimeException {}
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Map<String, Class<? extends Apunte>> TIPOS =
        Map.of("ingresado", Apunte.Ingresado.class, "gastado", Apunte.Gastado.class);

    public static void crearTabla() throws SQLException {
        Base.ejecutar("""
            drop table if exists libro;
            create table libro (hogar int, n int, tipo text not null, datos jsonb not null,
                                cuando timestamptz not null default now(), primary key (hogar, n))""");
    }

    public void anadir(int hogar, int versionLeida, Apunte a) throws SQLException {
        try (var db = Base.abrir(); var s = db.prepareStatement("insert into libro values (?, ?, ?, ?::jsonb) on conflict do nothing")) {
            s.setInt(1, hogar); s.setInt(2, versionLeida + 1);
            s.setString(3, a.getClass().getSimpleName().toLowerCase());
            s.setString(4, JSON.valueToTree(a).toString());
            if (s.executeUpdate() == 0) throw new HaCambiado();
        }
    }

    public List<Apunte> historia(int hogar, Timestamp hasta) throws SQLException {
        try (var db = Base.abrir(); var s = db.prepareStatement("select tipo, datos from libro where hogar = ? and cuando <= ? order by n")) {
            s.setInt(1, hogar); s.setTimestamp(2, hasta);
            var r = new ArrayList<Apunte>();
            for (var f = s.executeQuery(); f.next(); ) r.add(JSON.readValue(f.getString(2), TIPOS.get(f.getString(1))));
            return r;
        } catch (java.io.IOException e) { throw new IllegalStateException(e); }
    }

    /** La vista para leer deprisa. Se puede tirar y rehacer. */
    public static void rehacerSaldos() throws SQLException {
        Base.ejecutar("""
            drop table if exists saldo_actual;
            create table saldo_actual as
              select hogar, sum(case tipo when 'ingresado' then 1 else -1 end * (datos->>'centimos')::bigint) as centimos
                from libro group by hogar""");
    }
}
