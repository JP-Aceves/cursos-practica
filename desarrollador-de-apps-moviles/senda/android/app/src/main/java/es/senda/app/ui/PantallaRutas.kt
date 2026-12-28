package es.senda.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import senda.Dificultad
import senda.RUTAS
import senda.Ruta
import senda.comoHoras
import senda.comoKm
import senda.minutos

@Composable
fun RutasConEstado(vm: RutasViewModel, onAbrir: (Int) -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    PantallaRutas(ui, onAbrir = onAbrir, onMarcar = vm::alternar, onFiltrar = vm::filtrar)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PantallaRutas(
    ui: RutasUi,
    onAbrir: (Int) -> Unit,
    onMarcar: (Int) -> Unit,
    onFiltrar: (Dificultad?) -> Unit,
) {
    Scaffold(topBar = { TopAppBar(title = { Text("Rutas") }) }) { hueco ->
        Column(Modifier.padding(hueco).fillMaxSize()) {
            if (ui.sinConexion) Text(
                "Sin conexión. Ves lo último que se guardó.",
                Modifier.padding(horizontal = 16.dp), color = MaterialTheme.colorScheme.error,
            )
            Filtros(ui.filtro, onFiltrar)
            when {
                ui.cargando -> CircularProgressIndicator(
                    Modifier.padding(32.dp).semantics { contentDescription = "Cargando rutas" },
                )
                ui.rutas.isEmpty() -> Text("No hay rutas así.", Modifier.padding(16.dp))
                else -> LazyColumn {
                    items(ui.rutas, key = { it.id }) { FilaRuta(it, onAbrir, onMarcar); HorizontalDivider() }
                }
            }
        }
    }
}

@Composable
private fun Filtros(puesto: Dificultad?, onFiltrar: (Dificultad?) -> Unit) {
    val nombres = listOf(null to "Todas", Dificultad.FACIL to "Fácil", Dificultad.MEDIA to "Media", Dificultad.DURA to "Dura")
    FlowRow(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        nombres.forEach { (d, texto) ->
            FilterChip(selected = puesto == d, onClick = { onFiltrar(d) }, label = { Text(texto) })
        }
    }
}

@Composable
fun FilaRuta(ruta: Ruta, onAbrir: (Int) -> Unit, onMarcar: (Int) -> Unit) {
    Row(
        Modifier.fillMaxWidth()
            .clickable(onClickLabel = "abrir la ficha") { onAbrir(ruta.id) }
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(ruta.nombre, style = MaterialTheme.typography.titleMedium)
            Text("${ruta.km.comoKm()} · ${ruta.minutos.comoHoras()}")
            ruta.aviso?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
        Checkbox(
            checked = ruta.hecha, onCheckedChange = { onMarcar(ruta.id) },
            modifier = Modifier.semantics { contentDescription = "${ruta.nombre}, hecha" },
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun VistaPrevia() = TemaSenda { PantallaRutas(RutasUi(RUTAS, cargando = false), {}, {}, {}) }
