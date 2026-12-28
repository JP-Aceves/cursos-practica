import Foundation
import Testing
@testable import SendaNucleo

struct RutaTests {
    @Test func copiarNoComparte() {
        let a = rutasDePrueba[0]
        var b = a
        b.nombre = "Otra"
        #expect(a.nombre == "Laguna Negra")
    }

    @Test(arguments: [(10.0, 0, 120), (10.0, 600, 180), (0.0, 300, 30)])
    func laSubidaCuenta(km: Double, desnivel: Int, minutos: Int) {
        let r = Ruta(id: 0, nombre: "x", km: km, desnivel: desnivel, dificultad: .facil)
        #expect(r.minutos == minutos)
    }

    @Test func pasarseLanzaElErrorConSuDato() {
        var s = Salida(rutasDePrueba[0])
        #expect(throws: ErrorSalida.fueraDeRuta(maximo: 8.4)) { try s.avanzar(a: 9, minutos: 1) }
    }

    @Test func terminadaNoSeMueve() throws {
        var s = Salida(rutasDePrueba[0])
        try s.avanzar(a: 8.4, minutos: 130)
        #expect(s.estado == .terminada(minutos: 130))
        #expect(throws: ErrorSalida.yaTerminada) { try s.avanzar(a: 1, minutos: 1) }
    }
}

struct DestinoTests {
    @Test(arguments: [("senda://ruta/3", Destino.ficha(3)), ("senda://ajustes", .ajustes)])
    func enlacesBuenos(texto: String, destino: Destino) throws {
        #expect(Destino(try #require(URL(string: texto))) == destino)
    }

    @Test(arguments: ["https://ruta/3", "senda://ruta/tres", "senda://borrar/3", "senda://ruta"])
    func enlacesMalos(texto: String) throws {
        #expect(Destino(try #require(URL(string: texto))) == nil)
    }

    @Test func laPilaSePuedeGuardar() throws {
        let pila: [Destino] = [.ficha(3), .ajustes]
        #expect(try JSONDecoder().decode([Destino].self, from: JSONEncoder().encode(pila)) == pila)
    }
}

struct MapasTests {
    actor Contador { var n = 0; func suma() { n += 1 } }

    @Test func dosALaVezUnaDescarga() async throws {
        let c = Contador()
        let mapas = Mapas { _ in await c.suma(); try await Task.sleep(for: .milliseconds(20)); return Data(count: 5) }
        _ = try await descargarTodos([7, 7, 7], con: mapas)
        #expect(await c.n == 1)
    }

    @Test func unFalloNoSeGuarda() async throws {
        let c = Contador()
        let mapas = Mapas { _ in
            await c.suma()
            if await c.n == 1 { throw SinRed() }
            return Data(count: 5)
        }
        await #expect(throws: SinRed.self) { try await mapas.mapa(1) }
        let dato = try await mapas.mapa(1)
        #expect(dato.count == 5)
    }
}

@MainActor
struct ModeloTests {
    @Test func cargaYFiltra() async {
        let m = ModeloRutas(repo: RepositorioDePrueba())
        #expect(m.estado == .cargando)
        await m.refrescar()
        #expect(m.visibles.count == 6)
        m.filtro = .dura
        #expect(m.visibles.map(\.id) == [3, 6])
        #expect(m.ruta(1)?.nombre == "Laguna Negra")      // el filtro no la esconde a la ficha
    }

    @Test func sinRedEsUnEstado() async throws {
        let m = ModeloRutas(repo: RepositorioDePrueba(.failure(SinRed())))
        await m.refrescar()
        #expect(m.estado == .fallo("No se han podido cargar las rutas"))
        #expect(m.visibles.isEmpty)
    }

    @Test func marcarEsUnInterruptor() async throws {
        let m = ModeloRutas(repo: RepositorioDePrueba())
        await m.refrescar()
        let r = try #require(m.visibles.first)
        m.marcar(r)
        #expect(m.hechas == [1])
        m.marcar(r)
        #expect(m.hechas.isEmpty)
    }
}
