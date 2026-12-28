package es.senda.app

import android.app.Application
import android.content.Context
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.HiltAndroidApp
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import es.senda.app.datos.*
import javax.inject.Singleton
import senda.RepositorioLento

@Module
@InstallIn(SingletonComponent::class)
object Piezas {
    @Provides @Singleton
    fun base(@ApplicationContext contexto: Context): Base = abrirBase(contexto)

    @Provides
    fun rutas(base: Base): FuenteDeRutas = RutasDelMovil(base.rutas(), RepositorioLento())
}

@HiltAndroidApp
class SendaApp : Application()
