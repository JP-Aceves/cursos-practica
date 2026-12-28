package ver

import senda.*

fun main() {
    println(ficha(RUTAS.find { it.id == 1 }))
    println(ficha(RUTAS.find { it.id == 6 }))
    println(ficha(RUTAS.find { it.id == 99 }))
    val aviso: String? = RUTAS[0].aviso
    println(aviso?.length)
    println(aviso?.length ?: 0)
    println(aviso!!.length)
}
