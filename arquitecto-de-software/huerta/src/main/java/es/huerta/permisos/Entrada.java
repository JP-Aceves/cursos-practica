package es.huerta.permisos;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.*;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.proc.*;
import java.util.Set;

/** Convierte un token en un Quien, o falla. */
public final class Entrada {
    private final DefaultJWTProcessor<SecurityContext> lector = new DefaultJWTProcessor<>();

    public Entrada(JWKSet claves, String emisor, String yo) {
        lector.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.ES256, new ImmutableJWKSet<>(claves)));
        lector.setJWTClaimsSetVerifier(new DefaultJWTClaimsVerifier<>(yo,
            new JWTClaimsSet.Builder().issuer(emisor).build(), Set.of("sub", "exp", "casa", "papel")));
    }

    public Quien quien(String token) throws Exception {
        var c = lector.process(token, null);
        var hogar = c.getIntegerClaim("hogar");
        return new Quien(c.getSubject(), c.getStringClaim("casa"),
                         Quien.Papel.valueOf(c.getStringClaim("papel")), hogar == null ? 0 : hogar);
    }
}
