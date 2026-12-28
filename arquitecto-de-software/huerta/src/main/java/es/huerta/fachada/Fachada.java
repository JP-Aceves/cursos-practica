package es.huerta.fachada;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.*;

/** Delante de lo viejo. Cada ruta va a un sitio o a otro según una bandera. */
public final class Fachada {
    private final HttpClient http = HttpClient.newHttpClient();
    private final URI viejo, nuevo;
    private final Map<String, Boolean> migradas = new ConcurrentHashMap<>();

    public Fachada(URI viejo, URI nuevo) { this.viejo = viejo; this.nuevo = nuevo; }

    public void migrar(String prefijo, boolean si) { migradas.put(prefijo, si); }

    URI destino(String ruta) {
        boolean va = migradas.entrySet().stream().anyMatch(m -> m.getValue() && ruta.startsWith(m.getKey()));
        return (va ? nuevo : viejo).resolve(ruta);
    }

    public HttpServer abrir() throws IOException {
        var servidor = HttpServer.create(new InetSocketAddress(0), 0);
        servidor.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        servidor.createContext("/", x -> {
            var traza = Traza.seguir(x.getRequestHeaders().getFirst("traceparent"));
            var ida = HttpRequest.newBuilder(destino(x.getRequestURI().getPath())).timeout(Duration.ofSeconds(2))
                .header("traceparent", traza.cabecera()).build();
            try {
                var vuelta = http.send(ida, BodyHandlers.ofByteArray());
                x.sendResponseHeaders(vuelta.statusCode(), vuelta.body().length == 0 ? -1 : vuelta.body().length);
                x.getResponseBody().write(vuelta.body());
            } catch (IOException | InterruptedException e) {
                x.sendResponseHeaders(502, -1);
            } finally { x.close(); }
        });
        servidor.start();
        return servidor;
    }
}
