package es.senda.app

import android.content.Context
import androidx.core.net.toUri
import androidx.room3.Room
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.test.core.app.ApplicationProvider
import es.senda.app.datos.*
import kotlin.test.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.Request
import org.junit.Assume.assumeTrue
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Contra la API de verdad: node servidor.mjs, y SENDA_API=http://localhost:8080/ al pasar los tests. */
@RunWith(RobolectricTestRunner::class)
class ConServidorTest {
    private val api = System.getenv("SENDA_API")

    @Test fun `entra, apunta una salida y la manda`() = runBlocking {
        assumeTrue(api != null)
        val http = clienteHttp(); val url = api!!.toHttpUrl()
        assertEquals(6, RepositorioHttp(http, url).rutas().size)

        val sesion = Sesion(http, url, CajaEnMemoria())
        val i = Sesion.Intento()
        // aquí hace de navegador un cliente que no sigue la redirección
        val vuelta = http.newBuilder().followRedirects(false).build()
            .newCall(Request(sesion.paginaDeEntrada(i).toString().toHttpUrl())).execute().use { it.header("location")!! }
        assertTrue(sesion.terminar(i, vuelta.toUri()))

        val base = Room.inMemoryDatabaseBuilder<Base>(ApplicationProvider.getApplicationContext<Context>())
            .setDriver(AndroidSQLiteDriver()).build()
        val salidas = Salidas(base.salidas(), sesion.clienteConSesion(), url)
        salidas.apuntar(1, 140)
        assertTrue(salidas.enviarPendientes())
        assertEquals(Envio.ENVIADA, salidas.observar().first().single().envio)
        base.close()
    }
}
