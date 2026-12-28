import Foundation

public enum Dificultad: String, Codable, Sendable, CaseIterable { case facil, media, dura }

public struct Ruta: Identifiable, Hashable, Codable, Sendable {
    public let id: Int
    public var nombre: String
    public var km: Double
    public var desnivel: Int
    public var dificultad: Dificultad
    public var aviso: String?

    public init(id: Int, nombre: String, km: Double, desnivel: Int,
                dificultad: Dificultad, aviso: String? = nil) {
        self.id = id
        self.nombre = nombre
        self.km = km
        self.desnivel = desnivel
        self.dificultad = dificultad
        self.aviso = aviso
    }

    /// Una hora por cada 5 km y otra por cada 600 m de subida.
    public var minutos: Int { Int(km / 5 * 60 + Double(desnivel) / 600 * 60) }
}

extension Int {
    public var comoHoras: String { self < 60 ? "\(self) min" : "\(self / 60) h \(self % 60) min" }
}

extension Double {
    public var comoKm: String {
        formatted(.number.precision(.fractionLength(1)).locale(Locale(identifier: "es"))) + " km"
    }
}

public func ficha(_ ruta: Ruta?) -> String {
    guard let ruta else { return "Ruta no encontrada" }
    let aviso = ruta.aviso.map { " · AVISO: \($0)" } ?? ""
    return "\(ruta.nombre): \(ruta.km.comoKm), \(ruta.minutos.comoHoras)\(aviso)"
}
