package senda

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class ModeloRutas(
    private val repo: Repositorio,
    private val scope: CoroutineScope,
) {
    private val _estado = MutableStateFlow<EstadoRutas>(EstadoRutas.Cargando)
    val estado: StateFlow<EstadoRutas> = _estado.asStateFlow()

    fun refrescar() {
        scope.launch {
            _estado.value = EstadoRutas.Cargando
            _estado.value = cargar(repo)
        }
    }

    fun marcar(id: Int) = _estado.update { actual ->
        if (actual !is EstadoRutas.Lista) actual
        else actual.copy(rutas = actual.rutas.map {
            if (it.id == id) it.copy(hecha = !it.hecha) else it
        })
    }
}
