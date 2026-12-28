import SendaNucleo
import SwiftUI

struct Raiz: View {
    @Environment(ModeloRutas.self) private var modelo
    @State private var pila: [Destino] = []

    var body: some View {
        NavigationStack(path: $pila) {
            ListaRutas(modelo: modelo)
                .navigationDestination(for: Destino.self) { destino in
                    switch destino {
                    case .ficha(let id): FichaRuta(ruta: modelo.ruta(id))
                    case .ajustes: Ajustes()
                    }
                }
                .toolbar {
                    Button("Ajustes", systemImage: "gearshape") { pila.append(.ajustes) }
                }
        }
        .onOpenURL { enlace in
            if let destino = Destino(enlace) { pila = [destino] }
        }
    }
}

struct Ajustes: View {
    @AppStorage("soloPendientes") private var soloPendientes = false

    var body: some View {
        Form { Toggle("Enseñar solo las pendientes", isOn: $soloPendientes) }
            .navigationTitle("Ajustes")
    }
}
