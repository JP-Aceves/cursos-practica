import Foundation

/// A dónde se puede ir. La pila de navegación es una lista de estos.
public enum Destino: Hashable, Codable, Sendable {
    case ficha(Int)
    case ajustes

    /// senda://ruta/3 o senda://ajustes
    public init?(_ enlace: URL) {
        guard enlace.scheme == "senda" else { return nil }
        switch (enlace.host(), Int(enlace.lastPathComponent)) {
        case ("ruta", let id?): self = .ficha(id)
        case ("ajustes", _): self = .ajustes
        default: return nil
        }
    }
}
