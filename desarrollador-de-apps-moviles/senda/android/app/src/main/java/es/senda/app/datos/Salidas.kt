package es.senda.app.datos

import android.content.Context
import androidx.room3.Dao
import androidx.room3.Entity
import androidx.room3.Insert
import androidx.room3.PrimaryKey
import androidx.room3.Query
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import es.senda.app.SendaApp
import java.io.IOException
import java.util.UUID
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.Serializable
import okhttp3.HttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

enum class Envio { PENDIENTE, ENVIADA, RECHAZADA }

@Entity(tableName = "salidas")
data class SalidaFila(
    @PrimaryKey val id: String,                   // lo pone el móvil, no el servidor
    val ruta: Int,
    val minutos: Int,
    val envio: Envio = Envio.PENDIENTE,
)

@Dao
interface SalidasDao {
    @Query("SELECT * FROM salidas ORDER BY rowid DESC") fun observar(): Flow<List<SalidaFila>>
    @Query("SELECT * FROM salidas WHERE envio = 'PENDIENTE' ORDER BY rowid") suspend fun pendientes(): List<SalidaFila>
    @Insert suspend fun apuntar(s: SalidaFila)
    @Query("UPDATE salidas SET envio = :envio WHERE id = :id") suspend fun marcar(id: String, envio: Envio)
}

@Serializable
private data class SalidaJson(val ruta: Int, val minutos: Int)

class Salidas(private val dao: SalidasDao, private val cliente: OkHttpClient, private val base: HttpUrl) {
    fun observar(): Flow<List<SalidaFila>> = dao.observar()

    /** Guarda en el móvil y vuelve. No espera a la red. */
    suspend fun apuntar(ruta: Int, minutos: Int) =
        dao.apuntar(SalidaFila(UUID.randomUUID().toString(), ruta, minutos))

    /** true si no queda nada por enviar; false si conviene volver a intentarlo. */
    suspend fun enviarPendientes(): Boolean {
        for (s in dao.pendientes()) {
            try {
                enviar(s)
                dao.marcar(s.id, Envio.ENVIADA)
            } catch (e: ServidorRoto) {
                if (e.estado !in RECHAZOS) return false
                dao.marcar(s.id, Envio.RECHAZADA)   // repetirla dará lo mismo
            } catch (e: IOException) {
                return false
            }
        }
        return true
    }

    private suspend fun enviar(s: SalidaFila) {
        val cuerpo = formato.encodeToString(SalidaJson(s.ruta, s.minutos))
        val url = base.newBuilder().addPathSegment("salidas").addPathSegment(s.id).build()
        cliente.pedir(Request.Builder().url(url).put(cuerpo.toRequestBody(JSON)).build())
    }

    private companion object {
        val RECHAZOS = setOf(400, 404, 422)
        val JSON = "application/json".toMediaType()
    }
}

class EnviarSalidas(contexto: Context, p: WorkerParameters) : CoroutineWorker(contexto, p) {
    override suspend fun doWork(): Result {
        val salidas = (applicationContext as SendaApp).contenedor.salidas
        return if (salidas.enviarPendientes()) Result.success() else Result.retry()
    }
}

fun programarEnvio(contexto: Context) {
    val trabajo = OneTimeWorkRequestBuilder<EnviarSalidas>()
        .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
        .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
        .build()
    WorkManager.getInstance(contexto)
        .enqueueUniqueWork("salidas", ExistingWorkPolicy.APPEND_OR_REPLACE, trabajo)
}
