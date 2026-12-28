package es.senda.app.datos

import java.io.IOException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import senda.Repositorio
import senda.Ruta

interface FuenteDeRutas {
    fun observar(): Flow<List<Ruta>>
    suspend fun refrescar(): Boolean
    suspend fun alternar(id: Int)
}

/** La pantalla lee siempre del móvil. La red solo escribe en él. */
class RutasDelMovil(private val dao: RutasDao, private val red: Repositorio) : FuenteDeRutas {
    override fun observar(): Flow<List<Ruta>> = dao.observar().map { l -> l.map { it.aRuta() } }

    override suspend fun refrescar(): Boolean = try {
        dao.reemplazar(red.rutas().map { RutaFila(it.id, it.nombre, it.km, it.desnivel, it.dificultad, it.aviso) })
        true
    } catch (e: IOException) {
        false
    }

    override suspend fun alternar(id: Int) = dao.alternar(id)
}
