package es.senda.app

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** La app de verdad, con su base de datos, abierta sin emulador. */
@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w390dp-h800dp-420dpi")
class AppEnteraTest {
    @get:Rule val regla = createAndroidComposeRule<MainActivity>()

    private fun esperar(texto: String) = regla.waitUntilAtLeastOneExists(hasText(texto, substring = true), 5_000)

    @Test fun `abrir la ficha y volver`() {
        esperar("Cresta del Alba")
        regla.onNodeWithText("Cresta del Alba").performClick()
        esperar("1180 m de subida")
        regla.onNodeWithText("Volver").performClick()
        esperar("Laguna Negra")
    }

    @Test fun `al girar el móvil se conserva el filtro`() {
        esperar("Laguna Negra")
        regla.onNodeWithText("Dura").performClick()
        regla.waitUntilDoesNotExist(hasText("Laguna Negra"), 5_000)
        regla.activityRule.scenario.recreate()
        esperar("Cresta del Alba")
        regla.onNodeWithText("Laguna Negra").assertDoesNotExist()
    }

    @Test fun `al girar el móvil sigues en la ficha`() {
        esperar("Cresta del Alba")
        regla.onNodeWithText("Cresta del Alba").performClick()
        esperar("1180 m de subida")
        regla.activityRule.scenario.recreate()
        esperar("1180 m de subida")
    }
}
