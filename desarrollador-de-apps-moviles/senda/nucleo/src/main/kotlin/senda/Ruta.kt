package senda

import java.util.Locale

enum class Dificultad { FACIL, MEDIA, DURA }

data class Ruta(
    val id: Int,
    val nombre: String,
    val km: Double,
    val desnivel: Int,
    val dificultad: Dificultad,
    val aviso: String? = null,
    val hecha: Boolean = false,
)

// Una hora por cada 5 km y otra por cada 600 m de subida
val Ruta.minutos: Int
    get() = (km / 5 * 60 + desnivel / 600.0 * 60).toInt()

fun Int.comoHoras(): String = if (this < 60) "$this min" else "${this / 60} h ${this % 60} min"

fun Double.comoKm(): String = "%.1f km".format(Locale.forLanguageTag("es"), this)

fun ficha(ruta: Ruta?): String {
    val r = ruta ?: return "Ruta no encontrada"
    val aviso = r.aviso?.let { " · AVISO: $it" } ?: ""
    return "${r.nombre}: ${r.km.comoKm()}, ${r.minutos.comoHoras()}$aviso"
}
