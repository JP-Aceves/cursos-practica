package es.huerta.medidas;

import java.net.URI;
import java.net.http.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Tres copias detrás de nginx (docker compose up -d puerta). Cien socios ponen seis cosas en su cesta. */
public final class Balanceo {
    public static void main(String[] a) throws Exception {
        medir("Cada copia con su memoria", List.of(new ConcurrentHashMap<>(), new ConcurrentHashMap<>(), new ConcurrentHashMap<>()));
        var comun = new ConcurrentHashMap<String, Integer>();       // hace de Redis o de la base
        medir("Memoria común            ", List.of(comun, comun, comun));
    }

    static void medir(String nombre, List<? extends Map<String, Integer>> memorias) throws Exception {
        var copias = new ArrayList<com.sun.net.httpserver.HttpServer>();
        for (int i = 0; i < 3; i++) copias.add(Tienda.abrir(9001 + i, memorias.get(i)));
        Thread.sleep(300);
        var http = HttpClient.newHttpClient();
        int mal = 0, fallos = 0;
        for (int socio = 0; socio < 100; socio++) {
            String ultimo = "";
            for (int n = 0; n < 6; n++) {
                if (socio == 50 && n == 0) copias.get(1).stop(0);         // una copia se muere a mitad
                var r = http.send(HttpRequest.newBuilder(URI.create("http://localhost:9000/poner?s" + socio)).build(), HttpResponse.BodyHandlers.ofString());
                if (r.statusCode() != 200) fallos++;
                ultimo = r.body();
            }
            if (!ultimo.equals("6")) mal++;
        }
        copias.forEach(c -> c.stop(0));
        System.out.printf("%s  %d de 100 cestas mal, %d peticiones fallidas%n", nombre, mal, fallos);
        Thread.sleep(1500);
    }
}
