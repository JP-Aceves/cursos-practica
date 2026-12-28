package es.senda.app.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import es.senda.app.datos.FuenteDeRutas
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import senda.Dificultad
import senda.Ruta

data class RutasUi(
    val rutas: List<Ruta> = emptyList(),
    val filtro: Dificultad? = null,
    val cargando: Boolean = true,
    val sinConexion: Boolean = false,
)

@HiltViewModel
class RutasViewModel @Inject constructor(private val fuente: FuenteDeRutas) : ViewModel() {
    private data class Local(
        val filtro: Dificultad? = null, val cargando: Boolean = true, val sinConexion: Boolean = false,
    )
    private val local = MutableStateFlow(Local())

    val ui: StateFlow<RutasUi> = combine(fuente.observar(), local) { rutas, l ->
        RutasUi(
            rutas = rutas.filter { l.filtro == null || it.dificultad == l.filtro },
            filtro = l.filtro,
            cargando = l.cargando && rutas.isEmpty(),
            sinConexion = l.sinConexion,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), RutasUi())

    init { refrescar() }

    fun refrescar() = viewModelScope.launch {
        local.update { it.copy(cargando = true) }
        val bien = fuente.refrescar()
        local.update { it.copy(cargando = false, sinConexion = !bien) }
    }

    fun filtrar(d: Dificultad?) = local.update { it.copy(filtro = d) }
    fun alternar(id: Int) = viewModelScope.launch { fuente.alternar(id) }
}
