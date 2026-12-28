package es.huerta.fachada;

import java.util.HexFormat;
import java.util.concurrent.ThreadLocalRandom;

/** traceparent: 00-(traza, 32)-(paso, 16)-01 */
public record Traza(String traza, String paso) {
    public static Traza seguir(String cabecera) {
        boolean vale = cabecera != null && cabecera.matches("00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}");
        return new Traza(vale ? cabecera.substring(3, 35) : azar(16), azar(8));   // la traza sigue, el paso es nuevo
    }
    public String cabecera() { return "00-" + traza + "-" + paso + "-01"; }

    private static String azar(int bytes) {
        var b = new byte[bytes];
        ThreadLocalRandom.current().nextBytes(b);
        return HexFormat.of().formatHex(b);
    }
}
