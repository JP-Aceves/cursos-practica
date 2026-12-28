import ExpoModulesCore
import UIKit

final class SinBateria: Exception, @unchecked Sendable {
  override var reason: String { "El móvil no dice el nivel" }
}

public class BateriaModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Bateria")

    AsyncFunction("nivel") { () throws -> Int in
      UIDevice.current.isBatteryMonitoringEnabled = true
      let nivel = UIDevice.current.batteryLevel   // -1 si no se sabe
      guard nivel >= 0 else { throw SinBateria() }
      return Int(nivel * 100)
    }.runOnQueue(.main)
  }
}
