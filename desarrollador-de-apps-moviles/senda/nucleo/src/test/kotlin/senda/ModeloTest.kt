package senda

import java.io.IOException
import kotlin.test.*
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.*

@OptIn(ExperimentalCoroutinesApi::class)
class ModeloTest {
    private fun TestScope.modelo(hayRed: Boolean = true) =
        ModeloRutas(RepositorioLento(StandardTestDispatcher(testScheduler)) { hayRed }, this)

    @Test fun `refrescar publica la lista`() = runTest {
        val m = modelo()
        m.refrescar()
        assertEquals(EstadoRutas.Cargando, m.estado.value)
        advanceUntilIdle()
        assertEquals(6, assertIs<EstadoRutas.Lista>(m.estado.value).rutas.size)
        assertEquals(300, currentTime)
    }

    @Test fun `sin red el fallo es un estado`() = runTest {
        val m = modelo(hayRed = false)
        m.refrescar()
        advanceUntilIdle()
        assertEquals(EstadoRutas.Fallo(Motivo.SIN_RED), m.estado.value)
    }

    @Test fun `marcar cambia una y solo una`() = runTest {
        val m = modelo()
        m.refrescar()
        advanceUntilIdle()
        m.marcar(1)
        val lista = assertIs<EstadoRutas.Lista>(m.estado.value).rutas
        assertEquals(listOf(1, 4), lista.filter { it.hecha }.map { it.id })
    }

    @Test fun `marcar antes de cargar no hace nada`() = runTest {
        val m = modelo()
        m.marcar(1)
        assertEquals(EstadoRutas.Cargando, m.estado.value)
    }
}
