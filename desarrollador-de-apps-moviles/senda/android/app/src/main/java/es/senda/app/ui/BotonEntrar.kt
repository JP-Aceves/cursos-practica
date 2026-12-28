package es.senda.app.ui

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.browser.auth.AuthTabIntent
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import es.senda.app.datos.Sesion
import kotlinx.coroutines.launch

private val IntentoSaver = listSaver<Sesion.Intento, String>(
    save = { listOf(it.verificador, it.estado) },
    restore = { Sesion.Intento(it[0], it[1]) },
)

/** Abre el navegador del sistema y espera la vuelta. */
@Composable
fun BotonEntrar(sesion: Sesion, alTerminar: (Boolean) -> Unit) {
    var intento by rememberSaveable(stateSaver = IntentoSaver) { mutableStateOf(Sesion.Intento()) }
    val ambito = rememberCoroutineScope()
    val navegador = rememberLauncherForActivityResult(AuthTabIntent.AuthenticateUserResultContract()) { r ->
        val vuelta = r.resultUri
        if (r.resultCode == AuthTabIntent.RESULT_OK && vuelta != null) {
            ambito.launch { alTerminar(sesion.terminar(intento, vuelta)) }
        } else {
            alTerminar(false)
        }
    }
    Button(onClick = {
        intento = Sesion.Intento()                      // uno nuevo cada vez
        AuthTabIntent.Builder().build().launch(navegador, sesion.paginaDeEntrada(intento), Sesion.ESQUEMA)
    }) { Text("Entrar") }
}
