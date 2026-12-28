package es.huerta.cobros.adaptadores;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import es.huerta.cobros.dominio.Recibo;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.function.Function;

public final class CobrosHttp {
    /** GET /recibos/000123 */
    public static HttpServer abrir(Function<String, Recibo> buscar) throws IOException {
        var json = new ObjectMapper();
        var servidor = HttpServer.create(new InetSocketAddress(0), 0);
        servidor.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        servidor.createContext("/recibos/", x -> {
            var r = buscar.apply(x.getRequestURI().getPath().substring("/recibos/".length()));
            var cuerpo = json.writeValueAsBytes(r == null ? Map.of("error", "no existe") : Map.of(
                "id", r.id(), "hogar", r.hogar(), "estado", r.estado().name().toLowerCase(),
                "centimos", r.importe().centimos()));
            x.getResponseHeaders().set("content-type", "application/json");
            x.sendResponseHeaders(r == null ? 404 : 200, cuerpo.length);
            x.getResponseBody().write(cuerpo);
            x.close();
        });
        servidor.start();
        return servidor;
    }
}
