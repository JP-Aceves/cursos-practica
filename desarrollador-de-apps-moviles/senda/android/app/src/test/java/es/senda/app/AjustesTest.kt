package es.senda.app

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import es.senda.app.datos.Ajustes
import kotlin.test.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class AjustesTest {
    @Test fun `un ajuste sin poner tiene respuesta`() = runBlocking {
        val ajustes = Ajustes(ApplicationProvider.getApplicationContext<Context>())
        assertFalse(ajustes.soloPendientes.first())
        ajustes.ponerSoloPendientes(true)
        assertTrue(ajustes.soloPendientes.first())
    }
}
