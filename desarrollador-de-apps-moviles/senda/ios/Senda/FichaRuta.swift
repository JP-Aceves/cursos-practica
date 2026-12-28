import SendaNucleo
import SwiftUI

struct FichaRuta: View {
    let ruta: Ruta?

    var body: some View {
        if let ruta {
            List {
                LabeledContent("Distancia", value: ruta.km.comoKm)
                LabeledContent("Subida", value: "\(ruta.desnivel) m")
                LabeledContent("Tiempo", value: ruta.minutos.comoHoras)
                if let aviso = ruta.aviso { Text(aviso).foregroundStyle(.red) }
            }
            .navigationTitle(ruta.nombre)
        } else {
            ContentUnavailableView("Ruta no encontrada", systemImage: "map")
        }
    }
}
