package es.senda.app

import android.content.Context
import androidx.room3.Room
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.test.core.app.ApplicationProvider
import es.senda.app.datos.Base
import es.senda.app.datos.RutasDelMovil
import java.io.IOException
import kotlin.test.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import senda.RUTAS
import senda.Repositorio
import senda.Ruta

class RedDePrueba(var rutas: List<Ruta>? = RUTAS) : Repositorio {
    override suspend fun rutas() = rutas ?: throw IOException("sin red")
    override suspend fun avisos() = emptyMap<Int, String>()
}

@RunWith(RobolectricTestRunner::class)
class BaseTest {
    private val base = Room.inMemoryDatabaseBuilder<Base>(ApplicationProvider.getApplicationContext<Context>())
        .setDriver(AndroidSQLiteDriver()).build()
    private val red = RedDePrueba()
    private val rutas = RutasDelMovil(base.rutas(), red)

    @AfterTest fun cerrar() = base.close()

    @Test fun `lo guardado aguanta sin red`() = runBlocking {
        assertTrue(rutas.refrescar())
        red.rutas = null
        assertFalse(rutas.refrescar())
        assertEquals(6, rutas.observar().first().size)
    }

    @Test fun `refrescar no borra lo que has marcado`() = runBlocking {
        rutas.refrescar()
        rutas.alternar(5)
        red.rutas = RUTAS.map { it.copy(aviso = "Obras") }
        rutas.refrescar()
        val la5 = rutas.observar().first().first { it.id == 5 }
        assertTrue(la5.hecha)
        assertEquals("Obras", la5.aviso)
    }

    @Test fun `una ruta retirada desaparece`() = runBlocking {
        rutas.refrescar()
        red.rutas = RUTAS.drop(1)
        rutas.refrescar()
        assertEquals(5, rutas.observar().first().size)
    }
}
