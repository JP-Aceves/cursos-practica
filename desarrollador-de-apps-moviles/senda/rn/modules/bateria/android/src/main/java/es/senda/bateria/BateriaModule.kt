package es.senda.bateria

import android.os.BatteryManager
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SinBateria : CodedException("El móvil no dice el nivel")

class BateriaModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("Bateria")

        AsyncFunction("nivel") {
            val contexto = appContext.reactContext ?: throw Exceptions.ReactContextLost()
            val nivel = contexto.getSystemService(BatteryManager::class.java)
                .getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
            if (nivel !in 0..100) throw SinBateria()
            nivel
        }
    }
}
