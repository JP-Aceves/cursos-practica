import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let canal = FlutterMethodChannel(
      name: "es.senda/bateria",
      binaryMessenger: engineBridge.applicationRegistrar.messenger())
    canal.setMethodCallHandler { llamada, respuesta in
      guard llamada.method == "nivel" else { return respuesta(FlutterMethodNotImplemented) }
      UIDevice.current.isBatteryMonitoringEnabled = true
      let nivel = UIDevice.current.batteryLevel   // -1 si no se sabe
      respuesta(nivel < 0
        ? FlutterError(code: "sin_bateria", message: "El móvil no dice el nivel", details: nil)
        : Int(nivel * 100))
    }
  }
}
