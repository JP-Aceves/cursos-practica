package es.senda.app

import android.app.Application
import android.content.Context
import es.senda.app.datos.Ajustes
import es.senda.app.datos.CajaCifrada
import es.senda.app.datos.FuenteDeRutas
import es.senda.app.datos.RepositorioHttp
import es.senda.app.datos.RutasDelMovil
import es.senda.app.datos.Salidas
import es.senda.app.datos.Sesion
import es.senda.app.datos.abrirBase
import es.senda.app.datos.clienteHttp
import okhttp3.HttpUrl.Companion.toHttpUrl
import senda.RepositorioLento

/** El único sitio donde se decide qué implementación usa cada pieza. */
class Contenedor(contexto: Context) {
    private val base by lazy { abrirBase(contexto) }
    private val api = BuildConfig.API.toHttpUrl()
    private val http = clienteHttp()
    private val red = if (BuildConfig.CON_SERVIDOR) RepositorioHttp(http, api) else RepositorioLento()

    val rutas: FuenteDeRutas by lazy { RutasDelMovil(base.rutas(), red) }
    val sesion by lazy { Sesion(http, api, CajaCifrada(contexto)) }
    val salidas by lazy { Salidas(base.salidas(), sesion.clienteConSesion(), api) }
    val ajustes by lazy { Ajustes(contexto) }
}

class SendaApp : Application() {
    val contenedor by lazy { Contenedor(this) }
}
