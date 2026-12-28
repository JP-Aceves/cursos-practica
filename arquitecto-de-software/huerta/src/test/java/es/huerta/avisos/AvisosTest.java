package es.huerta.avisos;

import static org.junit.jupiter.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class AvisosTest {
    static class AvisadorFalso implements Avisador {
        final List<String> enviados = new ArrayList<>();
        int fallosAntes = 0;
        @Override public void enviar(String movil, String texto) {
            if (fallosAntes-- > 0) throw new SinRed("a propósito");
            enviados.add(movil);
        }
    }

    @Test void recuerda_a_todos() {
        var falso = new AvisadorFalso();
        assertEquals(2, new Recordatorio(falso).recordarCierre(List.of("600111222", "600333444")));
        assertEquals(List.of("600111222", "600333444"), falso.enviados);
    }

    @Test void el_orden_de_las_capas_importa() {
        var fuera = new ArrayList<String>();
        var dentro = new ArrayList<String>();
        var a = new AvisadorFalso(); a.fallosAntes = 2;
        var b = new AvisadorFalso(); b.fallosAntes = 2;
        new ConRegistro(new ConReintento(a, 3), fuera::add).enviar("600111222", "hola");
        new ConReintento(new ConRegistro(b, dentro::add), 3).enviar("600111222", "hola");
        assertEquals(1, fuera.size());     // un aviso
        assertEquals(3, dentro.size());    // tres intentos
        assertEquals("aviso a ***222", fuera.getFirst());
    }

    @Test void la_pasarela_traduce_y_distingue() throws Exception {
        var recibido = new ArrayList<String>();
        var servidor = HttpServer.create(new InetSocketAddress(0), 0);
        servidor.createContext("/bien", x -> {
            recibido.add(new String(x.getRequestBody().readAllBytes()));
            x.sendResponseHeaders(202, -1); x.close();
        });
        servidor.createContext("/roto", x -> { x.sendResponseHeaders(503, -1); x.close(); });
        servidor.createContext("/mal", x -> { x.sendResponseHeaders(422, -1); x.close(); });
        servidor.start();
        try {
            var base = "http://localhost:" + servidor.getAddress().getPort();
            new PasarelaSms(URI.create(base + "/bien")).enviar("600111222", "hola");
            assertEquals("{\"MSISDN\":\"34600111222\",\"TXT\":\"hola\"}", recibido.getFirst());
            assertThrows(SinRed.class, () -> new PasarelaSms(URI.create(base + "/roto")).enviar("600111222", "x"));
            assertThrows(IllegalArgumentException.class, () -> new PasarelaSms(URI.create(base + "/mal")).enviar("1", "x"));
        } finally { servidor.stop(0); }
    }

    interface Cierre { void cerrarTodo(); void cerrarUna(); }
    static class CierreReal implements Cierre {
        @Override public void cerrarTodo() { cerrarUna(); cerrarUna(); }   // se llama a sí mismo
        @Override public void cerrarUna() { }
    }

    @Test void el_que_se_pone_delante_no_ve_las_llamadas_de_dentro() {
        var apuntes = new ArrayList<String>();
        Cronometro.delante(Cierre.class, new CierreReal(), apuntes).cerrarTodo();
        assertEquals(List.of("cerrarTodo"), apuntes);                      // cerrarUna no aparece
    }
}
