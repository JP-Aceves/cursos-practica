package es.senda.app.datos

import android.net.Uri
import android.util.Base64
import androidx.core.net.toUri
import java.security.MessageDigest
import java.security.SecureRandom
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import okhttp3.Authenticator
import okhttp3.FormBody
import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request

@Serializable
data class Fichas(
    @SerialName("access_token") val acceso: String,
    @SerialName("refresh_token") val refresco: String,
)

/** Donde se guardan las fichas. En la app, CajaCifrada; en los tests, memoria. */
interface Caja {
    fun leer(): Fichas?
    fun guardar(f: Fichas?)
}

private fun base64Url(b: ByteArray) =
    Base64.encodeToString(b, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)

fun alAzar(): String = base64Url(ByteArray(32).also { SecureRandom().nextBytes(it) })

fun retoDe(verificador: String): String =
    base64Url(MessageDigest.getInstance("SHA-256").digest(verificador.toByteArray()))

class Sesion(private val cliente: OkHttpClient, private val base: HttpUrl, private val caja: Caja) {
    /** Lo que hay que recordar mientras la persona está en el navegador. */
    data class Intento(val verificador: String = alAzar(), val estado: String = alAzar())

    val dentro: Boolean get() = caja.leer() != null

    fun paginaDeEntrada(i: Intento): Uri = base.newBuilder().addPathSegment("entrar")
        .addQueryParameter("response_type", "code")
        .addQueryParameter("client_id", CLIENTE)
        .addQueryParameter("redirect_uri", RETORNO)
        .addQueryParameter("state", i.estado)
        .addQueryParameter("code_challenge", retoDe(i.verificador))
        .addQueryParameter("code_challenge_method", "S256")
        .build().toString().toUri()

    /** El navegador ha vuelto con una dirección. ¿Es la nuestra? */
    suspend fun terminar(i: Intento, vuelta: Uri): Boolean {
        val codigo = vuelta.getQueryParameter("code") ?: return false
        if (vuelta.getQueryParameter("state") != i.estado) return false
        caja.guardar(canjear("grant_type" to "authorization_code", "code" to codigo, "code_verifier" to i.verificador))
        return true
    }

    private suspend fun canjear(vararg campos: Pair<String, String>): Fichas {
        val cuerpo = FormBody.Builder().apply { campos.forEach { (k, v) -> add(k, v) } }.build()
        val url = base.newBuilder().addPathSegment("token").build()
        return formato.decodeFromString(cliente.pedir(Request(url, method = "POST", body = cuerpo)))
    }

    private val turno = Mutex()

    /** Una ficha buena después de un 401, o null si hay que volver a entrar. */
    suspend fun renovar(caducada: String): Fichas? = turno.withLock {
        val ahora = caja.leer() ?: return null
        if (ahora.acceso != caducada) return ahora     // otra petición ya la ha renovado
        try {
            canjear("grant_type" to "refresh_token", "refresh_token" to ahora.refresco).also(caja::guardar)
        } catch (e: ServidorRoto) {
            if (e.estado == 400) caja.guardar(null)    // el refresco ya no vale: fuera
            null
        }
    }

    fun salir() = caja.guardar(null)

    /** Un cliente que pone la ficha en cada petición y la renueva si hace falta. */
    fun clienteConSesion(): OkHttpClient = cliente.newBuilder()
        .addInterceptor { cadena ->
            val ficha = caja.leer()?.acceso ?: return@addInterceptor cadena.proceed(cadena.request())
            cadena.proceed(cadena.request().con(ficha))
        }
        .authenticator(Authenticator { _, respuesta ->
            if (respuesta.priorResponse != null) return@Authenticator null   // ya lo intentamos
            val usada = respuesta.request.header("Authorization")?.removePrefix("Bearer ") ?: return@Authenticator null
            runBlocking { renovar(usada) }?.let { respuesta.request.con(it.acceso) }
        })
        .build()

    private fun Request.con(ficha: String) = newBuilder().header("Authorization", "Bearer $ficha").build()

    companion object {
        const val CLIENTE = "senda-app"
        const val ESQUEMA = "es.senda.app"
        const val RETORNO = "$ESQUEMA:/vuelta"
    }
}
