import Foundation

public protocol Repositorio: Sendable {
    func rutas() async throws -> [Ruta]
}

public struct SinRed: Error { public init() {} }

public struct RepositorioDePrueba: Repositorio {
    let resultado: Result<[Ruta], any Error>
    public init(_ resultado: Result<[Ruta], any Error> = .success(rutasDePrueba)) {
        self.resultado = resultado
    }
    public func rutas() async throws -> [Ruta] { try resultado.get() }
}
