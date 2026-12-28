package ver

import senda.*

open class Zona
class Refugio : Zona()
fun Zona.rotulo() = "zona"
fun Refugio.rotulo() = "refugio"

fun main() {
    println(titular(EstadoRutas.Lista(RUTAS)))
    println(titular(EstadoRutas.Fallo(Motivo.SIN_RED)))
    println(RUTAS.pendientes().que(caben = 180).map { "${it.nombre} ${it.minutos.comoHoras()}" })
    println(RUTAS.porDificultad())
    val total = RUTAS.pendientes().fold(0.0) { suma, r -> suma + r.km }
    println("Quedan ${total.comoKm()}")

    val a = RUTAS[0]
    val b = a.copy(hecha = true)
    println("${a == a.copy()} ${a === a.copy()} ${a.hecha} ${b.hecha}")

    val z: Zona = Refugio()
    println("${z.rotulo()} ${Refugio().rotulo()}")
}
