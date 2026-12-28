package es.senda.app

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import es.senda.app.ui.PantallaRutas
import es.senda.app.ui.RutasUi
import es.senda.app.ui.TemaSenda
import kotlin.test.*
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import senda.RUTAS

/** Lo que recibe un lector de pantalla de cada cosa que se puede pulsar. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w390dp-h800dp-420dpi")
class LoQueSeOyeTest {
    @get:Rule val regla = createComposeRule()

    @Test fun `todo lo que se pulsa dice algo`() {
        regla.setContent { TemaSenda { PantallaRutas(RutasUi(RUTAS, cargando = false), {}, {}, {}) } }
        for (n in regla.onAllNodes(hasClickAction()).fetchSemanticsNodes()) {
            val c = n.config
            val texto = c.getOrNull(SemanticsProperties.Text).orEmpty().joinToString(", ") { it.text }
            val aparte = c.getOrNull(SemanticsProperties.ContentDescription).orEmpty().joinToString()
            val papel = c.getOrNull(SemanticsProperties.Role)
            val marca = c.getOrNull(SemanticsProperties.ToggleableState) ?: c.getOrNull(SemanticsProperties.Selected)
            println("OYE ${texto + aparte} | papel $papel | estado $marca | acción ${c.getOrNull(SemanticsActions.OnClick)?.label}")
            assertTrue((texto + aparte).isNotBlank())
        }
    }
}
