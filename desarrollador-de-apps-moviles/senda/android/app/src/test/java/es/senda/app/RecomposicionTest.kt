package es.senda.app

import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createComposeRule
import kotlin.test.*
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import senda.RUTAS
import senda.Ruta

/** Cuántas filas se vuelven a ejecutar al marcar una, y qué se recuerda al girar el móvil. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w390dp-h800dp-420dpi")
class RecomposicionTest {
    @get:Rule val regla = createComposeRule()
    private var filas = 0

    @Composable
    private fun FilaContada(ruta: Ruta) {
        SideEffect { filas++ }
        Text("${ruta.nombre} ${ruta.hecha}")
    }

    private fun alMarcarLaPrimera(cambio: (List<Ruta>) -> List<Ruta>): Int {
        var rutas by mutableStateOf(RUTAS)
        regla.setContent { LazyColumn { items(rutas, key = { it.id }) { FilaContada(it) } } }
        regla.waitForIdle()
        assertEquals(6, filas)
        filas = 0
        rutas = cambio(rutas)
        regla.waitForIdle()
        return filas
    }

    @Test fun `si las demás son las mismas, solo se repite una`() {
        val n = alMarcarLaPrimera { l -> l.map { if (it.id == 1) it.copy(hecha = true) else it } }
        println("RECOMP mismas: $n"); assertEquals(1, n)
    }

    @Test fun `aunque se copien todas, las iguales se saltan`() {
        val n = alMarcarLaPrimera { l -> l.map { it.copy(hecha = it.hecha || it.id == 1) } }
        println("RECOMP copiadas: $n"); assertEquals(1, n)
    }

    @Test fun `remember se pierde al girar y rememberSaveable no`() {
        val giro = StateRestorationTester(regla)
        var normal = 0; var guardado = 0
        lateinit var sumar: () -> Unit
        giro.setContent {
            var a by remember { mutableIntStateOf(0) }
            var b by rememberSaveable { mutableIntStateOf(0) }
            sumar = { a++; b++ }
            val (x, y) = a to b
            SideEffect { normal = x; guardado = y }
        }
        regla.runOnIdle { sumar(); sumar() }
        regla.waitForIdle()
        assertEquals(2 to 2, normal to guardado)
        giro.emulateSavedInstanceStateRestore()
        regla.waitForIdle()
        assertEquals(0 to 2, normal to guardado)
    }
}
