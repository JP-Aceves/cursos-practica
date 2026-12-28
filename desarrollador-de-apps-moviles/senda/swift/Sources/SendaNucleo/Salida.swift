public enum ErrorSalida: Error, Equatable {
    case fueraDeRuta(maximo: Double)
    case yaTerminada
}

/// Una salida al monte: en qué punto vas de una ruta.
public struct Salida: Equatable, Sendable {
    public enum Estado: Equatable, Sendable {
        case sinEmpezar
        case andando(km: Double)
        case terminada(minutos: Int)
    }

    public let ruta: Ruta
    public private(set) var estado: Estado = .sinEmpezar

    public init(_ ruta: Ruta) { self.ruta = ruta }

    public var progreso: Double {
        switch estado {
        case .sinEmpezar: 0
        case .andando(let km): km / ruta.km
        case .terminada: 1
        }
    }

    public mutating func avanzar(a km: Double, minutos: Int) throws {
        if case .terminada = estado { throw ErrorSalida.yaTerminada }
        guard (0...ruta.km).contains(km) else { throw ErrorSalida.fueraDeRuta(maximo: ruta.km) }
        estado = km == ruta.km ? .terminada(minutos: minutos) : .andando(km: km)
    }
}
