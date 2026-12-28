package es.huerta.pedidos.adaptadores;

import es.huerta.comun.*;
import es.huerta.pedidos.aplicacion.Cestas;
import es.huerta.pedidos.dominio.*;
import java.sql.*;
import java.util.*;

public final class CestasSql implements Cestas {
    public static void crearTablas() throws SQLException {
        Base.ejecutar("""
            drop table if exists linea; drop table if exists cesta;
            create table cesta (id uuid primary key, hogar int not null, cierre timestamptz not null,
                                cerrada boolean not null, version int not null);
            create table linea (cesta uuid references cesta, producto text, por_kilo bigint not null,
                                gramos int not null, primary key (cesta, producto))""");
    }

    @Override public Cesta de(UUID id) {
        try (var db = Base.abrir();
             var c = db.prepareStatement("select * from cesta where id = ?");
             var l = db.prepareStatement("select * from linea where cesta = ? order by producto")) {
            c.setObject(1, id); l.setObject(1, id);
            var lineas = new LinkedHashMap<Producto, Kilos>();
            for (var f = l.executeQuery(); f.next(); )
                lineas.put(new Producto(f.getString("producto"), new Dinero(f.getLong("por_kilo"))), new Kilos(f.getInt("gramos")));
            var f = c.executeQuery();
            f.next();
            return new Cesta(id, f.getInt("hogar"), f.getTimestamp("cierre").toInstant(), lineas,
                             f.getBoolean("cerrada"), f.getInt("version"));
        } catch (SQLException e) { throw new IllegalStateException(e); }
    }

    @Override public void guardar(Cesta c) {
        try { Base.transaccion(db -> { guardar(db, c); return null; }); }
        catch (SQLException e) { throw new IllegalStateException(e); }
    }

    public static void guardar(Connection db, Cesta c) throws SQLException {
        try (var s = db.prepareStatement("""
                insert into cesta values (?, ?, ?, ?, 1)
                on conflict (id) do update set cerrada = excluded.cerrada, version = cesta.version + 1
                 where cesta.version = ?""")) {
            s.setObject(1, c.id()); s.setInt(2, c.hogar()); s.setTimestamp(3, Timestamp.from(c.cierre()));
            s.setBoolean(4, c.cerrada()); s.setInt(5, c.version());
            if (s.executeUpdate() == 0) throw new HaCambiado();
        }
        try (var s = db.prepareStatement("""
                insert into linea values (?, ?, ?, ?)
                on conflict (cesta, producto) do update set gramos = excluded.gramos""")) {
            for (var l : c.lineas().entrySet()) {
                s.setObject(1, c.id()); s.setString(2, l.getKey().nombre());
                s.setLong(3, l.getKey().porKilo().centimos()); s.setInt(4, l.getValue().gramos());
                s.addBatch();
            }
            s.executeBatch();
        }
    }
}
