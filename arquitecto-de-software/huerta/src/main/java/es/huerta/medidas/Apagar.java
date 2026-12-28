package es.huerta.medidas;

import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** Se cambia el servidor con gente dentro. ¿Cuántos se quedan a medias? */
public final class Apagar {
    public static void main(String[] a) throws Exception {
        medir("De golpe           ", false);
        medir("Dejando terminar   ", true);
    }

    static HttpServer abrir() throws Exception {
        var s = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/", x -> {
            try { Thread.sleep(120); } catch (InterruptedException e) { }
            x.sendResponseHeaders(200, -1); x.close();
        });
        s.start();
        return s;
    }

    static void medir(String nombre, boolean esperando) throws Exception {
        var vieja = abrir(); var nueva = abrir();
        var destino = new AtomicReference<>(vieja);
        var mal = new AtomicInteger(); var bien = new AtomicInteger(); var sigue = new AtomicBoolean(true);
        try (var hilos = Executors.newFixedThreadPool(40)) {
            for (int i = 0; i < 40; i++) hilos.submit(() -> {
                var http = HttpClient.newHttpClient();
                while (sigue.get()) {
                    try {
                        http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + destino.get().getAddress().getPort() + "/")).build(), HttpResponse.BodyHandlers.discarding());
                        bien.incrementAndGet();
                    } catch (java.io.IOException e) { mal.incrementAndGet(); }
                }
                return null;
            });
            Thread.sleep(500);
            destino.set(nueva);                          // el balanceador deja de mandarle gente
            if (esperando) Thread.sleep(300);            // termina lo que tiene entre manos
            vieja.stop(0);
            Thread.sleep(500);
            sigue.set(false);
        }
        nueva.stop(0);
        System.out.printf("%s  %d bien, %d a medias%n", nombre, bien.get(), mal.get());
    }
}
