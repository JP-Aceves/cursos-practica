package es.senda.app

import es.senda.app.datos.*
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.test.*
import kotlin.time.measureTime
import kotlinx.coroutines.runBlocking
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import mockwebserver3.SocketEffect

class RedTest {
    private val servidor = MockWebServer().apply { start() }
    private val cliente = clienteHttp().newBuilder().callTimeout(1, TimeUnit.SECONDS).build()
    private val repo = RepositorioHttp(cliente, servidor.url("/"))

    @AfterTest fun parar() = servidor.close()

    private fun contesta(cuerpo: String, estado: Int = 200) =
        servidor.enqueue(MockResponse(code = estado, body = cuerpo))

    private fun ruta(id: Int) =
        """{"id":$id,"nombre":"Ruta $id","km":5.0,"desnivel":60,"dificultad":"facil","aviso":null,"nuevo":true}"""

    @Test fun `pide páginas hasta que no hay más`() = runBlocking {
        contesta("""{"rutas":[${ruta(1)},${ruta(2)}],"siguiente":2}""")
        contesta("""{"rutas":[${ruta(3)}],"siguiente":null}""")
        assertEquals(listOf(1, 2, 3), repo.rutas().map { it.id })
        assertEquals("/rutas?despues=0", servidor.takeRequest().target)
        assertEquals("/rutas?despues=2", servidor.takeRequest().target)
    }

    @Test fun `un 500 no es lo mismo que no tener red`(): Unit = runBlocking {
        contesta("""{"title":"Algo se ha roto"}""", 500)
        assertEquals(500, assertFailsWith<ServidorRoto> { repo.rutas() }.estado)
    }

    @Test fun `el wifi de la cafetería contesta 200 con una web`(): Unit = runBlocking {
        contesta("<h1>Portal de la cafetería</h1>")
        assertFailsWith<DatosRaros> { repo.rutas() }
    }

    @Test fun `si tarda demasiado, se corta`(): Unit = runBlocking {
        servidor.enqueue(MockResponse.Builder().code(200).body("{}").headersDelay(3, TimeUnit.SECONDS).build())
        val tardo = measureTime { assertFailsWith<IOException> { repo.rutas() } }
        assertTrue(tardo.inWholeMilliseconds < 2_000)
    }

    @Test fun `si se corta la conexión, es un fallo de red`(): Unit = runBlocking {
        servidor.enqueue(MockResponse.Builder().onRequestStart(SocketEffect.CloseSocket()).build())
        val e = assertFailsWith<IOException> { repo.rutas() }
        assertTrue(e !is ServidorRoto && e !is DatosRaros)
    }
}
