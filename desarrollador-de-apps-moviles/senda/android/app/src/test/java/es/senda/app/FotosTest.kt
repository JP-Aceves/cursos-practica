package es.senda.app

import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onRoot
import es.senda.app.ui.PantallaFicha
import es.senda.app.ui.PantallaRutas
import es.senda.app.ui.RutasUi
import es.senda.app.ui.TemaSenda
import java.io.File
import kotlin.test.*
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import senda.RUTAS

/** Guarda en build/fotos las pantallas dibujadas sin emulador. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w390dp-h800dp-420dpi")
class FotosTest {
    @get:Rule val regla = createComposeRule()

    private fun guardar(nombre: String) {
        val foto = regla.onRoot().captureToImage().asAndroidBitmap()
        File("build/fotos").apply { mkdirs() }.resolve("$nombre.png").outputStream()
            .use { foto.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun lista() {
        regla.setContent { TemaSenda { PantallaRutas(RutasUi(RUTAS, cargando = false), {}, {}, {}) } }
        guardar("lista")
    }

    @Test fun oscura() {
        regla.setContent { TemaSenda(oscuro = true) { PantallaRutas(RutasUi(RUTAS, cargando = false, sinConexion = true), {}, {}, {}) } }
        guardar("oscura")
    }

    @Test @Config(fontScale = 2f) fun letraGrande() {
        regla.setContent { TemaSenda { PantallaRutas(RutasUi(RUTAS, cargando = false), {}, {}, {}) } }
        guardar("letra-grande")
    }

    @Test fun ficha() {
        regla.setContent { TemaSenda { PantallaFicha(RUTAS[2]) {} } }
        guardar("ficha")
    }
}
