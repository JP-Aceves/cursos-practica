package ver

import kotlin.concurrent.thread
import kotlin.time.measureTime
import kotlinx.coroutines.*
import senda.*

fun memoria(): Long {
    System.gc()
    return Runtime.getRuntime().let { it.totalMemory() - it.freeMemory() } / 1_000_000
}

fun main() = runBlocking {
    val repo = RepositorioLento()
    repo.rutas()                                     // calienta la máquina virtual
    val seguido = measureTime { repo.rutas(); repo.avisos() }
    val alavez = measureTime {
        coroutineScope {
            val rutas = async { repo.rutas() }
            val avisos = async { repo.avisos() }
            rutas.await().size + avisos.await().size
        }
    }
    println("seguido ${seguido.inWholeMilliseconds} ms, a la vez ${alavez.inWholeMilliseconds} ms")

    val mala = launch {
        runCatching { delay(1_000) }
        println("mala: sigo viva después de cancelarme, isActive=$isActive")
    }
    val buena = launch {
        try { delay(1_000) } catch (e: CancellationException) { println("buena: cierro y me voy"); throw e }
        println("esto no sale")
    }
    delay(50)
    mala.cancelAndJoin(); buena.cancelAndJoin()

    val antes = memoria()
    val muchas = List(50_000) { launch { delay(3_000) } }
    yield()
    println("50.000 corrutinas esperando: ${memoria() - antes} MB, ${Thread.activeCount()} hilos")
    muchas.forEach { it.cancel() }
}
