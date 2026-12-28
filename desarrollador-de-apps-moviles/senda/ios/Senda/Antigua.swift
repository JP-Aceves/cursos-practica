import SendaNucleo
import SwiftUI
import UIKit

/// Una lista como se escribía antes de SwiftUI. Está para aprender a leerla.
final class RutasAntiguas: UITableViewController {
    var rutas: [Ruta] = [] {
        didSet { tableView.reloadData() }
    }
    var alElegir: ((Ruta) -> Void)?

    override func viewDidLoad() {
        super.viewDidLoad()
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "ruta")
    }

    override func tableView(_ tabla: UITableView, numberOfRowsInSection seccion: Int) -> Int {
        rutas.count
    }

    override func tableView(_ tabla: UITableView, cellForRowAt posicion: IndexPath) -> UITableViewCell {
        let celda = tabla.dequeueReusableCell(withIdentifier: "ruta", for: posicion)
        var contenido = celda.defaultContentConfiguration()
        contenido.text = rutas[posicion.row].nombre
        contenido.secondaryText = rutas[posicion.row].minutos.comoHoras
        celda.contentConfiguration = contenido
        return celda
    }

    override func tableView(_ tabla: UITableView, didSelectRowAt posicion: IndexPath) {
        alElegir?(rutas[posicion.row])
    }
}

/// El puente: la lista antigua, usada desde SwiftUI.
struct ListaAntigua: UIViewControllerRepresentable {
    let rutas: [Ruta]
    let alElegir: (Ruta) -> Void

    func makeUIViewController(context: Context) -> RutasAntiguas { RutasAntiguas(style: .plain) }

    func updateUIViewController(_ lista: RutasAntiguas, context: Context) {
        lista.rutas = rutas
        lista.alElegir = alElegir
    }
}
