package es.senda.app

import android.content.Context
import android.widget.CheckBox
import android.widget.FrameLayout
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.test.core.app.ApplicationProvider
import es.senda.app.antiguo.FilaAntigua
import kotlin.test.*
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import senda.RUTAS

@RunWith(RobolectricTestRunner::class)
class AntiguoTest {
    @get:Rule val regla = createComposeRule()

    @Test fun `la fila antigua avisa al marcar`() {
        val contexto = ApplicationProvider.getApplicationContext<Context>()
        var marcada = 0
        val fila = FilaAntigua.crear(FrameLayout(contexto), RUTAS[0]) { marcada = it }
        fila.findViewById<CheckBox>(R.id.hecha).performClick()
        assertEquals(1, marcada)
    }

    @Test fun `una vista antigua cabe dentro de Compose`() {
        var creada = false
        regla.setContent {
            Column {
                Text("Arriba, Compose")
                AndroidView(factory = { c -> FilaAntigua.crear(FrameLayout(c), RUTAS[0]) { }.also { creada = true } })
            }
        }
        regla.onNodeWithText("Arriba, Compose").assertIsDisplayed()
        assertTrue(creada)
    }
}
