package es.huerta.permisos;

import static es.huerta.permisos.Politica.Accion.*;
import static es.huerta.permisos.Quien.Papel.*;
import static org.junit.jupiter.api.Assertions.*;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.*;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jwt.*;
import es.huerta.permisos.Politica.CestaDe;
import java.util.*;
import org.junit.jupiter.api.*;

class PermisosTest {
    final CestaDe laMia = new CestaDe("huerta", 7);

    @Test void la_tabla_entera() {
        var ana = new Quien("ana", "huerta", SOCIO, 7);
        var beto = new Quien("beto", "huerta", SOCIO, 8);
        var nave = new Quien("nave", "huerta", ALMACEN, 0);
        var nora = new Quien("nora", "huerta", GERENTE, 0);
        var otra = new Quien("otra", "vergel", GERENTE, 0);
        var salen = new ArrayList<String>();
        for (var q : List.of(ana, beto, nave, nora, otra))
            for (var a : Politica.Accion.values()) if (Politica.puede(q, a, laMia)) salen.add(q.id() + " " + a);
        assertEquals(List.of("ana VER", "ana CAMBIAR", "nave VER", "nora VER", "nora CAMBIAR", "nora COBRAR"), salen);
    }

    // ---- el token
    static ECKey clave, ajena; static Entrada entrada;
    @BeforeAll static void claves() throws Exception {
        clave = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
        ajena = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
        entrada = new Entrada(new JWKSet(clave.toPublicJWK()), "https://entrar.huerta.example", "pedidos");
    }
    static JWTClaimsSet.Builder bueno() {
        return new JWTClaimsSet.Builder().subject("ana").issuer("https://entrar.huerta.example").audience("pedidos")
            .expirationTime(new Date(System.currentTimeMillis() + 600_000)).claim("casa", "huerta").claim("papel", "SOCIO").claim("hogar", 7);
    }
    static String firmar(ECKey k, JWTClaimsSet c) throws Exception {
        var t = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.ES256).keyID("k1").build(), c);
        t.sign(new ECDSASigner(k));
        return t.serialize();
    }

    @Test void el_bueno_entra() throws Exception {
        assertEquals(new Quien("ana", "huerta", SOCIO, 7), entrada.quien(firmar(clave, bueno().build())));
    }

    @Test void cinco_que_no() throws Exception {
        var malos = new LinkedHashMap<String, String>();
        malos.put("firmado con otra clave", firmar(ajena, bueno().build()));
        malos.put("caducado", firmar(clave, bueno().expirationTime(new Date(System.currentTimeMillis() - 600_000)).build()));
        malos.put("para otro servicio", firmar(clave, bueno().audience("cobros").build()));
        malos.put("de otro emisor", firmar(clave, bueno().issuer("https://malo.example").build()));
        malos.put("sin firmar", new PlainJWT(bueno().build()).serialize());
        malos.forEach((que, t) -> System.out.println(que + ": " + assertThrows(Exception.class, () -> entrada.quien(t), que).getMessage()));
    }
}
