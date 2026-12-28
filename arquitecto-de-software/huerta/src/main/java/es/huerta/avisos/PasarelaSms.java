package es.huerta.avisos;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;

/** Habla el idioma del proveedor. Es el único sitio que sabe que existe. */
public final class PasarelaSms implements Avisador {
    private final HttpClient http = HttpClient.newHttpClient();
    private final URI donde;

    public PasarelaSms(URI donde) { this.donde = donde; }

    @Override public void enviar(String movil, String texto) {
        var cuerpo = "{\"MSISDN\":\"34%s\",\"TXT\":\"%s\"}".formatted(movil, texto.replace("\"", "'"));
        var peticion = HttpRequest.newBuilder(donde).timeout(Duration.ofSeconds(2))
            .POST(HttpRequest.BodyPublishers.ofString(cuerpo)).build();
        try {
            int estado = http.send(peticion, BodyHandlers.discarding()).statusCode();
            if (estado >= 500) throw new SinRed("la pasarela dice " + estado);
            if (estado >= 400) throw new IllegalArgumentException("mensaje rechazado: " + estado);
        } catch (IOException e) {
            throw new SinRed(e.toString());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SinRed("interrumpido");
        }
    }
}
