import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking            // en Linux, la red va aparte
#endif

public enum FalloDeRed: Error, Equatable {
    case sinConexion
    case servidor(Int)
    case datosRaros
}

struct Pagina: Decodable {
    let rutas: [Ruta]
    let siguiente: Int?
}

public struct RepositorioHTTP: Repositorio {
    public typealias Pedir = @Sendable (URLRequest) async throws -> (Data, URLResponse)

    let base: URL
    let pedir: Pedir

    public init(base: URL, pedir: @escaping Pedir = { try await URLSession.shared.data(for: $0) }) {
        self.base = base
        self.pedir = pedir
    }

    public func rutas() async throws -> [Ruta] {
        var todas: [Ruta] = []
        var despues: Int? = 0
        while let desde = despues {
            let pagina = try await pagina(desde: desde)
            todas += pagina.rutas
            despues = pagina.siguiente
        }
        return todas
    }

    private func pagina(desde: Int) async throws -> Pagina {
        let url = base.appending(path: "rutas").appending(queryItems: [URLQueryItem(name: "despues", value: "\(desde)")])
        let (datos, respuesta) = try await enviar(URLRequest(url: url, timeoutInterval: 10))
        let estado = (respuesta as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(estado) else { throw FalloDeRed.servidor(estado) }
        do { return try JSONDecoder().decode(Pagina.self, from: datos) }
        catch { throw FalloDeRed.datosRaros }
    }

    private func enviar(_ peticion: URLRequest) async throws -> (Data, URLResponse) {
        do { return try await pedir(peticion) }
        catch let e as URLError where e.code == .cancelled { throw CancellationError() }
        catch is URLError { throw FalloDeRed.sinConexion }
    }
}
