import SendaNucleo
import SwiftData
import SwiftUI

extension EnvironmentValues {
    @Entry var repositorio: any Repositorio = RepositorioDePrueba()
}

/// La misma lista, leyendo siempre del móvil.
struct ListaGuardada: View {
    @Query(sort: \RutaGuardada.nombre) private var guardadas: [RutaGuardada]
    @Query private var marcas: [Marca]
    @Environment(\.modelContext) private var contexto
    @Environment(\.repositorio) private var repositorio
    @AppStorage("soloPendientes") private var soloPendientes = false
    @State private var sinConexion = false

    var body: some View {
        let hechas = Set(marcas.map(\.ruta))
        List {
            if sinConexion { Text("Sin conexión. Ves lo último que se guardó.").foregroundStyle(.red) }
            ForEach(guardadas.filter { !soloPendientes || !hechas.contains($0.numero) }) { guardada in
                NavigationLink(value: Destino.ficha(guardada.numero)) {
                    FilaRuta(ruta: guardada.ruta, hecha: hechas.contains(guardada.numero)) {
                        try? Despensa(contexto: contexto).alternar(guardada.numero)
                    }
                }
            }
        }
        .navigationTitle("Rutas")
        .task { await refrescar() }
        .refreshable { await refrescar() }
    }

    private func refrescar() async {
        do {
            try Despensa(contexto: contexto).reemplazar(con: try await repositorio.rutas())
            sinConexion = false
        } catch is CancellationError {
        } catch { sinConexion = true }
    }
}
