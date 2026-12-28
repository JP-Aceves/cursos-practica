package es.senda.app.datos

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.almacen: DataStore<Preferences> by preferencesDataStore("ajustes")
private val SOLO_PENDIENTES = booleanPreferencesKey("solo_pendientes")

class Ajustes(private val contexto: Context) {
    val soloPendientes: Flow<Boolean> = contexto.almacen.data.map { it[SOLO_PENDIENTES] ?: false }
    suspend fun ponerSoloPendientes(valor: Boolean) {
        contexto.almacen.edit { it[SOLO_PENDIENTES] = valor }
    }
}
