package senda

import java.io.IOException
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

interface Repositorio {
    suspend fun rutas(): List<Ruta>
    suspend fun avisos(): Map<Int, String>
}

class RepositorioLento(
    private val io: CoroutineDispatcher = Dispatchers.IO,
    private val hayRed: () -> Boolean = { true },
) : Repositorio {
    override suspend fun rutas(): List<Ruta> = withContext(io) {
        delay(300)                       // aquí irá la red
        if (!hayRed()) throw IOException("sin red")
        RUTAS
    }

    override suspend fun avisos(): Map<Int, String> = withContext(io) {
        delay(500)
        mapOf(2 to "Barro en la bajada")
    }
}

suspend fun cargar(repo: Repositorio): EstadoRutas = try {
    EstadoRutas.Lista(repo.rutas())
} catch (e: CancellationException) {
    throw e                              // la cancelación sigue su camino
} catch (e: IOException) {
    EstadoRutas.Fallo(Motivo.SIN_RED)
}
