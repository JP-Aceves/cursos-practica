import SendaNucleo
import SwiftData
import SwiftUI

@main
struct SendaApp: App {
    @State private var modelo = ModeloRutas(repo: RepositorioDePrueba())

    var body: some Scene {
        WindowGroup { Raiz().environment(modelo) }
            .modelContainer(for: [RutaGuardada.self, Marca.self])
    }
}
