package es.senda.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Claro = lightColorScheme(
    primary = Color(0xFF1F5F3F), secondaryContainer = Color(0xFFCFE8D9), error = Color(0xFFA03000),
)
private val Oscuro = darkColorScheme(
    primary = Color(0xFF8FD6AE), secondaryContainer = Color(0xFF2B4A3A), error = Color(0xFFFFB59A),
)

@Composable
fun TemaSenda(oscuro: Boolean = isSystemInDarkTheme(), contenido: @Composable () -> Unit) =
    MaterialTheme(colorScheme = if (oscuro) Oscuro else Claro, content = contenido)
