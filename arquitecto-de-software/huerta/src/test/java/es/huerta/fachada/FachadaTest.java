package es.huerta.fachada;

import static org.junit.jupiter.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import org.junit.jupiter.api.*;

class FachadaTest {
    static final List<String> trazas = new CopyOnWriteArrayList<>();

    static HttpServer responde(String que) throws Exception {
        var s = HttpServer.create(new InetSocketAddress(0), 0);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/", x -> {
            trazas.add(x.getRequestHeaders().getFirst("traceparent"));
            x.sendResponseHeaders(200, que.length()); x.getResponseBody().write(que.getBytes()); x.close();
        });
        s.start();
        return s;
    }
    static URI en(HttpServer s) { return URI.create("http://localhost:" + s.getAddress().getPort()); }

    @Test void se_cambia_y_se_vuelve_sin_perder_ni_una() throws Exception {
        var viejo = responde("vega"); var nuevo = responde("cobros");
        var fachada = new Fachada(en(viejo), en(nuevo));
        var puerta = fachada.abrir();
        var cuenta = new ConcurrentHashMap<String, AtomicInteger>();
        var sigue = new AtomicBoolean(true);
        var http = HttpClient.newHttpClient();
        try (var hilos = Executors.newFixedThreadPool(8)) {
            for (int i = 0; i < 8; i++) hilos.submit(() -> {
                while (sigue.get()) {
                    var r = http.send(HttpRequest.newBuilder(en(puerta).resolve("/recibos/1")).build(), HttpResponse.BodyHandlers.ofString());
                    cuenta.computeIfAbsent(r.statusCode() + " " + r.body(), k -> new AtomicInteger()).incrementAndGet();
                }
                return null;
            });
            Thread.sleep(500); fachada.migrar("/recibos", true);
            Thread.sleep(500); fachada.migrar("/recibos", false);
            Thread.sleep(300); sigue.set(false);
        }
        System.out.println(cuenta);
        assertEquals(Set.of("200 vega", "200 cobros"), cuenta.keySet());
        viejo.stop(0); nuevo.stop(0); puerta.stop(0);
    }

    @Test void la_traza_sigue_y_el_paso_cambia() {
        var llega = "00-5c1e0a9d2f4b47e8a1c3d7f09b2e6a41-1a2b3c4d5e6f7081-01";
        var sale = Traza.seguir(llega);
        assertEquals("5c1e0a9d2f4b47e8a1c3d7f09b2e6a41", sale.traza());
        assertNotEquals("1a2b3c4d5e6f7081", sale.paso());
        assertEquals(32, Traza.seguir("cualquier cosa").traza().length());
    }
}
