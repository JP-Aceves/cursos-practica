import Foundation
import SendaNucleo

final class Caja { var n = 0; init(_ n: Int) { self.n = n } }

final class Guia {
    let nombre: String
    var grupo: Grupo?
    init(_ n: String) { nombre = n }
    deinit { print("  se libera \(nombre)") }
}
final class Grupo {
    var guia: Guia?
    deinit { print("  se libera el grupo") }
}
final class GrupoDebil {
    weak var guia: Guia?
    deinit { print("  se libera el grupo débil") }
}
final class GuiaBien {
    var grupo: GrupoDebil?
    deinit { print("  se libera la guía") }
}
actor Contador { var n = 0; func suma() { n += 1 } }

switch CommandLine.arguments.dropFirst().first ?? "valores" {
case "valores":
    print(ficha(rutasDePrueba.first { $0.id == 1 }))
    print(ficha(rutasDePrueba.first { $0.id == 6 }))
    print(ficha(rutasDePrueba.first { $0.id == 99 }))
    let a = rutasDePrueba[0]
    var b = a
    b.nombre = "Otra"
    print("struct:", a.nombre, "/", b.nombre)
    let c = Caja(1), d = c
    d.n = 2
    print("class:", c.n, "/", d.n)
case "errores":
    var salida = Salida(rutasDePrueba[0])
    do {
        try salida.avanzar(a: 4.2, minutos: 60)
        print("progreso", salida.progreso)
        try salida.avanzar(a: 9, minutos: 70)
    } catch ErrorSalida.fueraDeRuta(let maximo) {
        print("esa ruta acaba en el \(maximo.comoKm)")
    } catch { print("otro:", error) }
    print("con try?:", (try? salida.avanzar(a: 8.4, minutos: 130)) != nil, salida.estado)
    print("ciclo:")
    do { let g = Guia("Marta"), q = Grupo(); g.grupo = q; q.guia = g }
    print("  (nada)")
    print("sin ciclo:")
    do { let g = GuiaBien(), q = GrupoDebil(); g.grupo = q; _ = q }
case "mapas":
    let bajadas = Contador()
    let lenta: Descarga = { id in
        await bajadas.suma()
        try await Task.sleep(for: .milliseconds(200))
        return Data(count: id * 1000)
    }
    let ingenuo = MapasIngenuo(descargar: lenta)
    async let x = ingenuo.mapa(3)
    async let y = ingenuo.mapa(3)
    _ = try await (x, y)
    print("ingenuo:", await bajadas.n, "descargas del mismo mapa")
    let otras = Contador()
    let mapas = Mapas { id in
        await otras.suma()
        try await Task.sleep(for: .milliseconds(200))
        return Data(count: id * 1000)
    }
    let reloj = ContinuousClock()
    let t = try await reloj.measure {
        print(try await descargarTodos([1, 2, 3, 3, 3, 4], con: mapas).sorted { $0.key < $1.key })
    }
    print("con la tarea guardada:", await otras.n, "descargas,", t.formatted(.units(allowed: [.milliseconds], width: .abbreviated)))
default: print("valores | errores | mapas")
}
