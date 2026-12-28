package es.senda.app.datos

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.File
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** El fichero lleva las fichas cifradas. La llave no sale nunca del Keystore. */
class CajaCifrada(contexto: Context) : Caja {
    private val fichero = File(contexto.noBackupFilesDir, "sesion")   // fuera de la copia de seguridad

    private fun llave(): SecretKey {
        val almacen = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (almacen.getKey("sesion", null) as SecretKey?)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(
                KeyGenParameterSpec.Builder("sesion", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build(),
            )
            generateKey()
        }
    }

    override fun guardar(f: Fichas?) {
        if (f == null) { fichero.delete(); return }
        val c = Cipher.getInstance(MODO).apply { init(Cipher.ENCRYPT_MODE, llave()) }
        fichero.writeBytes(c.iv + c.doFinal(formato.encodeToString(f).toByteArray()))
    }

    override fun leer(): Fichas? = try {
        val b = fichero.takeIf { it.exists() }?.readBytes() ?: return null
        val c = Cipher.getInstance(MODO).apply { init(Cipher.DECRYPT_MODE, llave(), GCMParameterSpec(128, b, 0, 12)) }
        formato.decodeFromString(String(c.doFinal(b, 12, b.size - 12)))
    } catch (e: GeneralSecurityException) {
        null                                          // llave perdida: se vuelve a entrar
    }

    private companion object { const val MODO = "AES/GCM/NoPadding" }
}
