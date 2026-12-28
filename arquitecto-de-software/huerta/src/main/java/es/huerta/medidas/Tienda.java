package es.huerta.medidas;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.*;
import java.util.concurrent.*;

/** Una copia de la tienda. Con «memoria» guarda la cesta a medias dentro; sin ella, la guarda en un sitio común. */
public final class Tienda {
    public static HttpServer abrir(int puerto, Map<String, Integer> cestas) throws Exception {
        var s = HttpServer.create(new InetSocketAddress(puerto), 0);
        s.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        s.createContext("/poner", x -> {
            int van = cestas.merge(x.getRequestURI().getQuery(), 1, Integer::sum);
            var b = String.valueOf(van).getBytes();
            x.sendResponseHeaders(200, b.length); x.getResponseBody().write(b); x.close();
        });
        s.start();
        return s;
    }
}
