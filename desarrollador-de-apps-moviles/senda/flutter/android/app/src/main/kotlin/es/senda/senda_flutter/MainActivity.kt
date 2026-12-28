package es.senda.senda_flutter

import android.os.BatteryManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "es.senda/bateria")
            .setMethodCallHandler { llamada, respuesta ->
                when (llamada.method) {
                    "nivel" -> {
                        val nivel = getSystemService(BatteryManager::class.java)
                            .getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                        if (nivel in 0..100) respuesta.success(nivel)
                        else respuesta.error("sin_bateria", "El móvil no dice el nivel", null)
                    }
                    else -> respuesta.notImplemented()
                }
            }
    }
}
