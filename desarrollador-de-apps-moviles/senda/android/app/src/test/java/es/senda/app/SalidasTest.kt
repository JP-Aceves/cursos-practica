package es.senda.app

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import androidx.room3.Room
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.test.core.app.ApplicationProvider
import es.senda.app.datos.*
import kotlin.test.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class SalidasTest {
    private val contexto = ApplicationProvider.getApplicationContext<Context>()
    private val base = Room.inMemoryDatabaseBuilder<Base>(contexto).setDriver(AndroidSQLiteDriver()).build()
    private val servidor = MockWebServer().apply { start() }
    private val salidas = Salidas(base.salidas(), clienteHttp(), servidor.url("/"))

    @AfterTest fun cerrar() { base.close(); servidor.close() }

    private fun contesta(estado: Int) = servidor.enqueue(MockResponse(code = estado))
    private suspend fun envios() = salidas.observar().first().map { it.envio }

    @Test fun `apuntar no necesita red`() = runBlocking {
        servidor.close()
        salidas.apuntar(ruta = 1, minutos = 140)
        assertFalse(salidas.enviarPendientes())
        assertEquals(listOf(Envio.PENDIENTE), envios())
    }

    @Test fun `si se pierde la respuesta, repite con el mismo identificador`() = runBlocking {
        salidas.apuntar(1, 140)
        contesta(503); contesta(200)
        assertFalse(salidas.enviarPendientes())
        assertTrue(salidas.enviarPendientes())
        assertEquals(servidor.takeRequest().target, servidor.takeRequest().target)
        assertEquals(listOf(Envio.ENVIADA), envios())
    }

    @Test fun `una rechazada no atasca a las demás`() = runBlocking {
        salidas.apuntar(99, 10); salidas.apuntar(1, 140)
        contesta(422); contesta(201)
        assertTrue(salidas.enviarPendientes())
        assertEquals(listOf(Envio.ENVIADA, Envio.RECHAZADA), envios())
    }

    @Test fun `la base de la versión 1 conserva lo marcado`() = runBlocking {
        SQLiteDatabase.openOrCreateDatabase(contexto.getDatabasePath("senda.db").apply { parentFile!!.mkdirs() }, null).use {
            it.execSQL("CREATE TABLE rutas (id INTEGER NOT NULL, nombre TEXT NOT NULL, km REAL NOT NULL, desnivel INTEGER NOT NULL, dificultad TEXT NOT NULL, aviso TEXT, PRIMARY KEY(id))")
            it.execSQL("CREATE TABLE hechas (ruta INTEGER NOT NULL, PRIMARY KEY(ruta))")
            it.execSQL("INSERT INTO rutas VALUES (4, 'Molinos del río', 6.0, 60, 'FACIL', NULL)")
            it.execSQL("INSERT INTO hechas VALUES (4)")
            it.version = 1
        }
        val nueva = abrirBase(contexto)
        assertTrue(nueva.rutas().observar().first().single().hecha)
        assertTrue(nueva.salidas().pendientes().isEmpty())
        nueva.close()
    }
}
