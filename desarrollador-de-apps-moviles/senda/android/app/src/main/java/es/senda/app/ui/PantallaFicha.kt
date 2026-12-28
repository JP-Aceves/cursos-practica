package es.senda.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import senda.Ruta
import senda.comoHoras
import senda.comoKm
import senda.minutos

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PantallaFicha(ruta: Ruta?, onVolver: () -> Unit) {
    Scaffold(topBar = {
        TopAppBar(title = { Text("Ficha") }, navigationIcon = { TextButton(onVolver) { Text("Volver") } })
    }) { hueco ->
        Column(Modifier.padding(hueco).padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (ruta == null) { Text("Ruta no encontrada"); return@Column }
            Text(ruta.nombre, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
            Text("${ruta.km.comoKm()}, ${ruta.desnivel} m de subida, ${ruta.minutos.comoHoras()}")
            ruta.aviso?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
    }
}
