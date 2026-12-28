package es.huerta.medidas;

import es.huerta.comun.Base;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** La versión vieja sigue viva mientras se cambia la base. ¿Se entera alguien? */
public final class CambiarColumna {
    public static void main(String[] a) throws Exception {
        medir("De golpe          ", () -> Base.ejecutar("alter table casa rename column calle to via"));
        medir("Añadir y retirar  ", () -> {
            Base.ejecutar("alter table casa add column via text");                       // 1. añadir
            Base.ejecutar("""
                create function copiar() returns trigger language plpgsql as $$
                begin new.via := coalesce(new.via, new.calle); return new; end $$;
                create trigger copiar before insert or update on casa for each row execute function copiar();
                update casa set via = calle where via is null""");                       // 2. rellenar
        });
    }

    interface Cambio { void hacer() throws Exception; }

    static void medir(String nombre, Cambio cambio) throws Exception {
        Base.ejecutar("""
            drop table if exists casa; drop function if exists copiar;
            create table casa as select n as id, 'Olmo ' || n as calle from generate_series(1, 20000) n;
            alter table casa add primary key (id)""");
        var bien = new AtomicInteger(); var mal = new AtomicInteger(); var sigue = new AtomicBoolean(true);
        try (var hilos = Executors.newFixedThreadPool(6)) {
            for (int h = 0; h < 6; h++) hilos.submit(() -> {
                try (var db = Base.abrir(); var s = db.createStatement()) {
                    while (sigue.get()) {
                        try { s.executeUpdate("update casa set calle = 'Fresno 1' where id = " + ThreadLocalRandom.current().nextInt(1, 20001)); bien.incrementAndGet(); }
                        catch (java.sql.SQLException e) { mal.incrementAndGet(); }
                        Thread.sleep(2);
                    }
                }
                return null;
            });
            Thread.sleep(700); cambio.hacer(); Thread.sleep(700);
            sigue.set(false);
        }
        System.out.printf("%s  %5d bien, %5d errores en la versión vieja%n", nombre, bien.get(), mal.get());
    }
}
