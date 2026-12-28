package es.senda.app.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import kotlinx.serialization.Serializable

@Serializable data object Lista : NavKey
@Serializable data class Ficha(val id: Int) : NavKey

@Composable
fun Navegacion(rutasDelMovil: es.senda.app.datos.FuenteDeRutas) {
    val pila = rememberNavBackStack(Lista)
    NavDisplay(
        backStack = pila,
        onBack = { pila.removeLastOrNull() },
        entryDecorators = listOf(
            rememberSaveableStateHolderNavEntryDecorator(),
            rememberViewModelStoreNavEntryDecorator(),      // un ViewModel por entrada de la pila
        ),
        entryProvider = entryProvider {
            entry<Lista> {
                RutasConEstado(hiltViewModel<RutasViewModel>(), onAbrir = { pila.add(Ficha(it)) })
            }
            entry<Ficha> { clave ->
                val rutas by rutasDelMovil.observar().collectAsStateWithLifecycle(emptyList())
                PantallaFicha(rutas.find { it.id == clave.id }, onVolver = { pila.removeLastOrNull() })
            }
        },
    )
}
