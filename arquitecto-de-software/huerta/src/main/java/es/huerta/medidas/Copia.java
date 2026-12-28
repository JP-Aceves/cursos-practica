package es.huerta.medidas;

import java.sql.*;

/** Escribo en la principal y leo en la copia. ¿Veo lo mío? */
public final class Copia {
    static final int VECES = 300;

    public static void main(String[] a) throws Exception {
        try (var principal = abrir(5433); var copia = abrir(5434)) {
            sql(principal, "create table if not exists saldo (id int primary key, valor int not null)");
            sql(principal, "insert into saldo values (1, 0) on conflict do nothing");
            Thread.sleep(300);
            medir(principal, copia, "La copia, cuando pueda  ", "", "on");
            medir(principal, copia, "La copia la ha guardado ", "copia", "on");
            medir(principal, copia, "La copia ya la enseña   ", "copia", "remote_apply");
            sql(principal, "alter system set synchronous_standby_names = ''");
            sql(principal, "select pg_reload_conf()");
        }
    }

    static void medir(Connection p, Connection c, String nombre, String espera, String modo) throws Exception {
        sql(p, "alter system set synchronous_standby_names = '" + espera + "'");
        sql(p, "select pg_reload_conf()");
        Thread.sleep(500);
        sql(p, "set synchronous_commit = " + modo);
        int viejas = 0;
        long escribir = 0;
        for (int i = 1; i <= VECES; i++) {
            long t = System.nanoTime();
            sql(p, "update saldo set valor = valor + 1 where id = 1");
            escribir += System.nanoTime() - t;
            if (leer(c) != leer(p)) viejas++;
        }
        System.out.printf("%s  %3d de %d lecturas viejas  escribir: %.2f ms%n", nombre, viejas, VECES, escribir / 1e6 / VECES);
    }

    static int leer(Connection db) throws SQLException {
        try (var s = db.createStatement(); var f = s.executeQuery("select valor from saldo where id = 1")) { f.next(); return f.getInt(1); }
    }
    static void sql(Connection db, String q) throws SQLException { try (var s = db.createStatement()) { s.execute(q); } }
    static Connection abrir(int puerto) throws SQLException {
        return DriverManager.getConnection("jdbc:postgresql://localhost:" + puerto + "/huerta", "huerta", "huerta");
    }
}
