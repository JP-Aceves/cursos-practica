import SendaNucleo
import SwiftUI

struct ListaRutas: View {
    @Bindable var modelo: ModeloRutas

    var body: some View {
        List {
            FiltroDificultad(filtro: $modelo.filtro)
            ForEach(modelo.visibles) { ruta in
                NavigationLink(value: Destino.ficha(ruta.id)) {
                    FilaRuta(ruta: ruta, hecha: modelo.hechas.contains(ruta.id)) { modelo.marcar(ruta) }
                }
            }
        }
        .overlay {
            switch modelo.estado {
            case .cargando: ProgressView("Cargando rutas")
            case .fallo(let motivo): ContentUnavailableView(motivo, systemImage: "wifi.slash")
            case .lista: EmptyView()
            }
        }
        .navigationTitle("Rutas")
        .task { await modelo.refrescar() }
        .refreshable { await modelo.refrescar() }
    }
}

struct FiltroDificultad: View {
    @Binding var filtro: Dificultad?

    var body: some View {
        Picker("Dificultad", selection: $filtro) {
            Text("Todas").tag(Dificultad?.none)
            ForEach(Dificultad.allCases, id: \.self) { d in
                Text(d.rawValue.capitalized).tag(Dificultad?.some(d))
            }
        }
        .pickerStyle(.segmented)
    }
}

#Preview("Con rutas") {
    NavigationStack { ListaRutas(modelo: ModeloRutas(repo: RepositorioDePrueba())) }
}

#Preview("Sin red") {
    NavigationStack { ListaRutas(modelo: ModeloRutas(repo: RepositorioDePrueba(.failure(SinRed())))) }
}
