import SendaNucleo
import SwiftUI

struct FilaRuta: View {
    let ruta: Ruta
    let hecha: Bool
    let alMarcar: () -> Void

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text(ruta.nombre).font(.headline)
                Text("\(ruta.km.comoKm) · \(ruta.minutos.comoHoras)")
                if let aviso = ruta.aviso {
                    Label(aviso, systemImage: "exclamationmark.triangle").foregroundStyle(.red)
                }
            }
            .accessibilityElement(children: .combine)
            Spacer()
            Button(action: alMarcar) {
                Image(systemName: hecha ? "checkmark.square.fill" : "square")
                    .font(.title2)
                    .frame(minWidth: 44, minHeight: 44)
            }
            .buttonStyle(.borderless)
            .accessibilityLabel("\(ruta.nombre), hecha")
            .accessibilityAddTraits(hecha ? .isSelected : [])
        }
    }
}

#Preview {
    List {
        FilaRuta(ruta: rutasDePrueba[0], hecha: false, alMarcar: {})
        FilaRuta(ruta: rutasDePrueba[5], hecha: true, alMarcar: {})
    }
}
