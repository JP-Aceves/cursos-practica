import SendaNucleo
import SwiftData
import Testing
@testable import Senda

@MainActor
struct DespensaTests {
    let contenedor: ModelContainer
    let despensa: Despensa

    init() throws {
        contenedor = try ModelContainer(
            for: RutaGuardada.self, Marca.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true))
        despensa = Despensa(contexto: contenedor.mainContext)
    }

    @Test func refrescarNoBorraLoMarcado() throws {
        try despensa.reemplazar(con: rutasDePrueba)
        try despensa.alternar(5)
        var nuevas = rutasDePrueba
        nuevas[4].aviso = "Obras"
        try despensa.reemplazar(con: nuevas)

        let marcas = try contenedor.mainContext.fetch(FetchDescriptor<Marca>())
        let guardadas = try contenedor.mainContext.fetch(FetchDescriptor<RutaGuardada>())
        #expect(marcas.map(\.ruta) == [5])
        #expect(guardadas.count == 6)
        #expect(guardadas.first { $0.numero == 5 }?.aviso == "Obras")
    }

    @Test func unaRutaRetiradaDesaparece() throws {
        try despensa.reemplazar(con: rutasDePrueba)
        try despensa.reemplazar(con: Array(rutasDePrueba.dropFirst()))
        #expect(try contenedor.mainContext.fetchCount(FetchDescriptor<RutaGuardada>()) == 5)
    }
}
