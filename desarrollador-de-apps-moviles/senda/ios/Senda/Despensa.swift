import Foundation
import SendaNucleo
import SwiftData

@Model
final class RutaGuardada {
    @Attribute(.unique) var numero: Int
    var nombre: String
    var km: Double
    var desnivel: Int
    var dificultad: Dificultad
    var aviso: String?

    init(_ r: Ruta) {
        numero = r.id
        nombre = r.nombre
        km = r.km
        desnivel = r.desnivel
        dificultad = r.dificultad
        aviso = r.aviso
    }

    var ruta: Ruta {
        Ruta(id: numero, nombre: nombre, km: km, desnivel: desnivel, dificultad: dificultad, aviso: aviso)
    }
}

/// Lo que ha hecho la persona. El servidor no toca esta tabla.
@Model
final class Marca {
    @Attribute(.unique) var ruta: Int
    init(ruta: Int) { self.ruta = ruta }
}

@MainActor
struct Despensa {
    let contexto: ModelContext

    func reemplazar(con nuevas: [Ruta]) throws {
        let vivas = Set(nuevas.map(\.id))
        for vieja in try contexto.fetch(FetchDescriptor<RutaGuardada>()) where !vivas.contains(vieja.numero) {
            contexto.delete(vieja)
        }
        for ruta in nuevas { contexto.insert(RutaGuardada(ruta)) }     // si ya estaba, la actualiza
        try contexto.save()
    }

    func alternar(_ id: Int) throws {
        let buscada = FetchDescriptor<Marca>(predicate: #Predicate { $0.ruta == id })
        if let marca = try contexto.fetch(buscada).first {
            contexto.delete(marca)
        } else {
            contexto.insert(Marca(ruta: id))
        }
        try contexto.save()
    }
}
