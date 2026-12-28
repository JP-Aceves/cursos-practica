package es.senda.app

import es.senda.app.datos.FuenteDeRutas
import es.senda.app.ui.RutasViewModel
import kotlin.test.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.*
import senda.Dificultad
import senda.RUTAS
import senda.Ruta

class FuenteFalsa(private val hayRed: Boolean = true, inicial: List<Ruta> = emptyList()) : FuenteDeRutas {
    private val guardadas = MutableStateFlow(inicial)
    override fun observar() = guardadas
    override suspend fun refrescar(): Boolean { if (hayRed) guardadas.value = RUTAS; return hayRed }
    override suspend fun alternar(id: Int) =
        guardadas.update { l -> l.map { if (it.id == id) it.copy(hecha = !it.hecha) else it } }
}

@OptIn(ExperimentalCoroutinesApi::class)
class RutasViewModelTest {
    @BeforeTest fun antes() = Dispatchers.setMain(StandardTestDispatcher())
    @AfterTest fun despues() = Dispatchers.resetMain()

    private fun TestScope.escuchado(fuente: FuenteDeRutas) = RutasViewModel(fuente).also { vm ->
        backgroundScope.launch { vm.ui.collect { } }      // sin nadie mirando, no hay estado
        advanceUntilIdle()
    }

    @Test fun `carga y deja de cargar`() = runTest {
        val vm = escuchado(FuenteFalsa())
        assertEquals(6, vm.ui.value.rutas.size)
        assertFalse(vm.ui.value.cargando)
    }

    @Test fun `el filtro no pierde las demás`() = runTest {
        val vm = escuchado(FuenteFalsa())
        vm.filtrar(Dificultad.DURA); advanceUntilIdle()
        assertEquals(listOf(3, 6), vm.ui.value.rutas.map { it.id })
        vm.filtrar(null); advanceUntilIdle()
        assertEquals(6, vm.ui.value.rutas.size)
    }

    @Test fun `sin red enseña lo guardado y lo dice`() = runTest {
        val vm = escuchado(FuenteFalsa(hayRed = false, inicial = RUTAS.take(2)))
        assertEquals(2, vm.ui.value.rutas.size)
        assertTrue(vm.ui.value.sinConexion)
    }

    @Test fun `marcar vuelve por el flujo`() = runTest {
        val vm = escuchado(FuenteFalsa())
        vm.alternar(1); advanceUntilIdle()
        assertTrue(vm.ui.value.rutas.first { it.id == 1 }.hecha)
    }
}
