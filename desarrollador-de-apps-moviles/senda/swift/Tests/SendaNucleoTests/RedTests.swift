import Foundation
import Testing
@testable import SendaNucleo
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

struct RedTests {
    let base = URL(string: "https://api.senda.test")!

    func repo(_ estado: Int, _ cuerpo: String) -> RepositorioHTTP {
        RepositorioHTTP(base: base) { p in
            (Data(cuerpo.utf8), HTTPURLResponse(url: p.url!, statusCode: estado, httpVersion: nil, headerFields: nil)!)
        }
    }

    @Test func pidePaginasHastaElFinal() async throws {
        let repo = RepositorioHTTP(base: base) { p in
            let primera = p.url!.query() == "despues=0"
            let r = #"{"id":\#(primera ? 1 : 2),"nombre":"Ruta","km":5,"desnivel":60,"dificultad":"facil","aviso":null}"#
            let cuerpo = #"{"rutas":[\#(r)],"siguiente":\#(primera ? "1" : "null")}"#
            return (Data(cuerpo.utf8), HTTPURLResponse(url: p.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!)
        }
        #expect(try await repo.rutas().map(\.id) == [1, 2])
    }

    @Test func cadaFalloTieneSuNombre() async {
        await #expect(throws: FalloDeRed.servidor(500)) { try await repo(500, "").rutas() }
        await #expect(throws: FalloDeRed.datosRaros) { try await repo(200, "<h1>Portal de la cafetería</h1>").rutas() }
        let sin = RepositorioHTTP(base: base) { _ in throw URLError(.notConnectedToInternet) }
        await #expect(throws: FalloDeRed.sinConexion) { try await sin.rutas() }
    }

    @Test func irseNoEsUnFallo() async {
        let repo = RepositorioHTTP(base: base) { _ in throw URLError(.cancelled) }
        await #expect(throws: CancellationError.self) { try await repo.rutas() }
    }
}
