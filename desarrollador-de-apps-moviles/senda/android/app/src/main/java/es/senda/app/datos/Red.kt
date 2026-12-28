package es.senda.app.datos

import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.coroutines.executeAsync
import senda.Dificultad
import senda.Repositorio
import senda.Ruta

@Serializable
data class RutaJson(
    val id: Int,
    val nombre: String,
    val km: Double,
    val desnivel: Int,
    val dificultad: DificultadJson,
    val aviso: String? = null,
) {
    fun aRuta() = Ruta(id, nombre, km, desnivel, dificultad.valor, aviso)
}

@Serializable
enum class DificultadJson(val valor: Dificultad) {
    @SerialName("facil") Facil(Dificultad.FACIL),
    @SerialName("media") Media(Dificultad.MEDIA),
    @SerialName("dura") Dura(Dificultad.DURA),
}

@Serializable
data class Pagina(val rutas: List<RutaJson>, val siguiente: Int?)

/** El servidor ha contestado, pero no con lo que pedimos. */
class ServidorRoto(val estado: Int) : IOException("El servidor ha contestado $estado")
class DatosRaros(causa: Exception) : IOException("La respuesta no se entiende", causa)

val formato = Json { ignoreUnknownKeys = true }   // un campo nuevo no rompe la app vieja

fun clienteHttp(): OkHttpClient = OkHttpClient.Builder()
    .callTimeout(10, TimeUnit.SECONDS)            // la petición entera, de principio a fin
    .build()

/** Pide y comprueba. Devuelve el cuerpo solo si el servidor ha dicho que sí. */
suspend fun OkHttpClient.pedir(peticion: Request): String =
    newCall(peticion).executeAsync().use { r ->
        if (!r.isSuccessful) throw ServidorRoto(r.code)
        r.body.string()
    }

class RepositorioHttp(private val cliente: OkHttpClient, private val base: HttpUrl) : Repositorio {
    override suspend fun rutas(): List<Ruta> = buildList {
        var despues: Int? = 0
        while (despues != null) {
            val pagina = pagina(despues)
            addAll(pagina.rutas.map { it.aRuta() })
            despues = pagina.siguiente
        }
    }

    private suspend fun pagina(despues: Int): Pagina {
        val url = base.newBuilder().addPathSegment("rutas")
            .addQueryParameter("despues", "$despues").build()
        val cuerpo = cliente.pedir(Request(url))
        return try {
            formato.decodeFromString(cuerpo)
        } catch (e: SerializationException) {
            throw DatosRaros(e)
        }
    }

    override suspend fun avisos(): Map<Int, String> =
        rutas().mapNotNull { r -> r.aviso?.let { r.id to it } }.toMap()
}
