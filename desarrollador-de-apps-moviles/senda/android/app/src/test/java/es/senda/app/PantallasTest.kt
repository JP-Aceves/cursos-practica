package es.senda.app

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import es.senda.app.ui.PantallaRutas
import es.senda.app.ui.RutasUi
import es.senda.app.ui.TemaSenda
import kotlin.test.*
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import senda.RUTAS

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w390dp-h800dp-420dpi")
class PantallasTest {
    @get:Rule val regla = createComposeRule()

    private fun ver(ui: RutasUi, onAbrir: (Int) -> Unit = {}, onMarcar: (Int) -> Unit = {}) =
        regla.setContent { TemaSenda { PantallaRutas(ui, onAbrir, onMarcar, {}) } }

    @Test fun `pulsar la fila abre y la casilla solo marca`() {
        var abierta = 0; var marcada = 0
        ver(RutasUi(RUTAS, cargando = false), { abierta = it }, { marcada = it })
        regla.onNodeWithContentDescription("Laguna Negra, hecha").performClick()
        assertEquals(0 to 1, abierta to marcada)
        regla.onNodeWithText("Laguna Negra").performClick()
        assertEquals(1, abierta)
    }

    @Test fun `sin conexión lo dice y sigue enseñando`() {
        ver(RutasUi(RUTAS, cargando = false, sinConexion = true))
        regla.onNodeWithText("Sin conexión", substring = true).assertIsDisplayed()
        regla.onNodeWithText("Laguna Negra").assertIsDisplayed()
    }

    @Test fun `todo lo que se pulsa mide 48 o más`() {
        ver(RutasUi(RUTAS, cargando = false))
        val tocables = regla.onAllNodes(hasClickAction()).fetchSemanticsNodes()
        assertEquals(4 + 6 + 6, tocables.size)             // filtros, filas y casillas
        for (n in tocables) {
            val alto = with(n.layoutInfo.density) { n.touchBoundsInRoot.height.toDp().value }
            assertTrue(alto >= 47.9f, "mide $alto: ${n.config}")
        }
    }
}
