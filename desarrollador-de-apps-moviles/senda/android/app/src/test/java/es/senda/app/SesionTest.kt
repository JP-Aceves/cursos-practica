package es.senda.app

import androidx.core.net.toUri
import es.senda.app.datos.*
import kotlin.test.*
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.runBlocking
import mockwebserver3.Dispatcher
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import mockwebserver3.RecordedRequest
import okhttp3.Request
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

class CajaEnMemoria(private var f: Fichas? = null) : Caja {
    override fun leer() = f
    override fun guardar(f: Fichas?) { this.f = f }
}

@RunWith(RobolectricTestRunner::class)
class SesionTest {
    private val servidor = MockWebServer().apply { start() }
    private val caja = CajaEnMemoria()
    private val sesion = Sesion(clienteHttp(), servidor.url("/"), caja)

    @AfterTest fun parar() = servidor.close()

    @Test fun `el reto es el del ejemplo de la norma`() = assertEquals(
        "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
        retoDe("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
    )

    @Test fun `una vuelta que no es nuestra se ignora`() = runBlocking {
        val i = Sesion.Intento()
        assertFalse(sesion.terminar(i, "es.senda.app:/vuelta?code=robado&state=otro".toUri()))
        assertEquals(0, servidor.requestCount)
        assertFalse(sesion.dentro)
    }

    @Test fun `tres peticiones con la ficha caducada renuevan una sola vez`() = runBlocking {
        caja.guardar(Fichas("vieja", "refresco-1"))
        var renovaciones = 0
        servidor.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest) = when {
                request.target == "/token" -> {
                    renovaciones++
                    MockResponse(body = """{"access_token":"nueva","refresh_token":"refresco-2","expires_in":600}""")
                }
                request.headers["Authorization"] == "Bearer nueva" -> MockResponse(body = "[]")
                else -> MockResponse(code = 401)
            }
        }
        val c = sesion.clienteConSesion()
        val r = List(3) { async { c.pedir(Request(servidor.url("/salidas"))) } }.awaitAll()
        assertEquals(listOf("[]", "[]", "[]"), r)
        assertEquals(1, renovaciones)
    }

    @Test fun `si el refresco ya no vale, se cierra la sesión`(): Unit = runBlocking {
        caja.guardar(Fichas("vieja", "gastado"))
        servidor.enqueue(MockResponse(code = 401)); servidor.enqueue(MockResponse(code = 400))
        assertEquals(401, assertFailsWith<ServidorRoto> {
            sesion.clienteConSesion().pedir(Request(servidor.url("/salidas")))
        }.estado)
        assertFalse(sesion.dentro)
    }
}
