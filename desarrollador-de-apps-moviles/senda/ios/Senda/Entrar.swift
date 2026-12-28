import AuthenticationServices
import CryptoKit
import SwiftUI

/// Lo que hay que recordar mientras la persona está en el navegador.
struct Intento {
    let verificador = Self.alAzar()
    let estado = Self.alAzar()
    var reto: String { Data(SHA256.hash(data: Data(verificador.utf8))).base64Url }

    private static func alAzar() -> String {
        SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) }.base64Url
    }

    func pagina(en base: URL) -> URL {
        base.appending(path: "entrar").appending(queryItems: [
            .init(name: "response_type", value: "code"),
            .init(name: "client_id", value: "senda-app"),
            .init(name: "redirect_uri", value: "es.senda.app:/vuelta"),
            .init(name: "state", value: estado),
            .init(name: "code_challenge", value: reto),
            .init(name: "code_challenge_method", value: "S256"),
        ])
    }

    func codigo(de vuelta: URL) -> String? {
        let partes = URLComponents(url: vuelta, resolvingAgainstBaseURL: false)?.queryItems ?? []
        guard partes.first(where: { $0.name == "state" })?.value == estado else { return nil }
        return partes.first { $0.name == "code" }?.value
    }
}

extension Data {
    var base64Url: String {
        base64EncodedString().replacing("+", with: "-").replacing("/", with: "_").replacing("=", with: "")
    }
}

struct BotonEntrar: View {
    let base: URL
    let alEntrar: (_ codigo: String, _ verificador: String) async -> Void
    @Environment(\.webAuthenticationSession) private var navegador

    var body: some View {
        Button("Entrar") {
            Task {
                let intento = Intento()
                guard let vuelta = try? await navegador.authenticate(
                    using: intento.pagina(en: base), callbackURLScheme: "es.senda.app"),
                    let codigo = intento.codigo(de: vuelta) else { return }
                await alEntrar(codigo, intento.verificador)
            }
        }
    }
}
