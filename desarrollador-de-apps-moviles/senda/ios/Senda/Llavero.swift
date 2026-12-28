import Foundation
import Security

struct Fichas: Codable, Equatable {
    let acceso: String
    let refresco: String

    enum CodingKeys: String, CodingKey {
        case acceso = "access_token"
        case refresco = "refresh_token"
    }
}

/// Las fichas, en el llavero del sistema. Solo en este iPhone y con él desbloqueado.
struct Llavero {
    private let busqueda: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "es.senda.app",
        kSecAttrAccount as String: "sesion",
    ]

    func leer() -> Fichas? {
        var pregunta = busqueda
        pregunta[kSecReturnData as String] = true
        var salida: CFTypeRef?
        guard SecItemCopyMatching(pregunta as CFDictionary, &salida) == errSecSuccess,
              let datos = salida as? Data else { return nil }
        return try? JSONDecoder().decode(Fichas.self, from: datos)
    }

    func guardar(_ fichas: Fichas?) throws {
        SecItemDelete(busqueda as CFDictionary)
        guard let fichas else { return }
        var nuevo = busqueda
        nuevo[kSecValueData as String] = try JSONEncoder().encode(fichas)
        nuevo[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        let estado = SecItemAdd(nuevo as CFDictionary, nil)
        guard estado == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(estado)) }
    }
}
