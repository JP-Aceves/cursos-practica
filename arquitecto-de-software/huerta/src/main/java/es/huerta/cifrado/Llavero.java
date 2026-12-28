package es.huerta.cifrado;

import java.nio.ByteBuffer;
import java.security.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Cada hogar tiene su clave. La clave de cada hogar va cifrada con la maestra. */
public final class Llavero {
    private final SecretKey maestra;                                // en producción no sale del KMS
    private final Map<Integer, byte[]> envueltas = new ConcurrentHashMap<>();
    public Llavero(SecretKey maestra) { this.maestra = maestra; }

    public byte[] cerrar(int hogar, String texto) throws GeneralSecurityException {
        if (!envueltas.containsKey(hogar)) envueltas.put(hogar, cifrar(maestra, nueva().getEncoded(), "hogar/" + hogar));
        return cifrar(claveDe(hogar), texto.getBytes(java.nio.charset.StandardCharsets.UTF_8), "hogar/" + hogar);
    }
    public String abrir(int hogar, byte[] sobre) throws GeneralSecurityException {
        return new String(descifrar(claveDe(hogar), sobre, "hogar/" + hogar), java.nio.charset.StandardCharsets.UTF_8);
    }
    /** Tirar la clave deja ilegible todo lo suyo, también en las copias de seguridad. */
    public void olvidar(int hogar) { envueltas.remove(hogar); }

    private SecretKey claveDe(int hogar) throws GeneralSecurityException {
        var e = envueltas.get(hogar);
        if (e == null) throw new KeyException("Olvidado");
        return new SecretKeySpec(descifrar(maestra, e, "hogar/" + hogar), "AES");
    }

    public static SecretKey nueva() throws GeneralSecurityException {
        var g = KeyGenerator.getInstance("AES");
        g.init(256);
        return g.generateKey();
    }
    private static byte[] cifrar(SecretKey k, byte[] claro, String de) throws GeneralSecurityException {
        var iv = new byte[12];
        new SecureRandom().nextBytes(iv);                           // uno nuevo cada vez
        var c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, k, new GCMParameterSpec(128, iv));
        c.updateAAD(de.getBytes());                                 // de quién es: no se puede cambiar de fila
        var cerrado = c.doFinal(claro);
        return ByteBuffer.allocate(12 + cerrado.length).put(iv).put(cerrado).array();
    }
    private static byte[] descifrar(SecretKey k, byte[] sobre, String de) throws GeneralSecurityException {
        var c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, sobre, 0, 12));
        c.updateAAD(de.getBytes());
        return c.doFinal(sobre, 12, sobre.length - 12);
    }
}
