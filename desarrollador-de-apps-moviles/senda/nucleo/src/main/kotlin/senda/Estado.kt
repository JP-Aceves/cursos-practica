package senda

sealed interface EstadoRutas {
    data object Cargando : EstadoRutas
    data class Lista(val rutas: List<Ruta>) : EstadoRutas
    data class Fallo(val motivo: Motivo) : EstadoRutas
}

enum class Motivo { SIN_RED, SERVIDOR }

fun titular(estado: EstadoRutas): String = when (estado) {
    EstadoRutas.Cargando -> "Cargando rutas"
    is EstadoRutas.Lista -> "${estado.rutas.size} rutas, ${estado.rutas.count { it.hecha }} hechas"
    is EstadoRutas.Fallo -> when (estado.motivo) {
        Motivo.SIN_RED -> "Sin conexión"
        Motivo.SERVIDOR -> "El servidor no responde"
    }
}

fun List<Ruta>.pendientes(): List<Ruta> = filter { !it.hecha }

fun List<Ruta>.que(caben: Int): List<Ruta> = filter { it.minutos <= caben }.sortedBy { it.minutos }

fun List<Ruta>.porDificultad(): Map<Dificultad, List<String>> =
    groupBy({ it.dificultad }, { it.nombre })
