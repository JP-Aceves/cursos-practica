package ver

import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import senda.*

fun partes(): Flow<String> = flow {
    println("  (empiezo de cero)")
    var n = 0
    while (true) { delay(100); emit("parte ${++n}") }
}

fun main() = runBlocking {
    partes().take(2).collect { println(it) }
    partes().take(1).collect { println(it) }

    val modelo = ModeloRutas(RepositorioLento(), this)
    val oyente = launch { modelo.estado.collect { println("pantalla: ${titular(it)}") } }
    modelo.refrescar()
    delay(500)
    modelo.marcar(1)
    delay(50)
    modelo.marcar(99)          // no existe: el estado queda igual
    delay(50)
    oyente.cancel()
}
