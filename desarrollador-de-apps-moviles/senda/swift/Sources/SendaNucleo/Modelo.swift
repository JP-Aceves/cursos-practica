import Observation

@MainActor @Observable
public final class ModeloRutas {
    public enum Estado: Equatable {
        case cargando
        case lista([Ruta])
        case fallo(String)
    }

    public private(set) var estado: Estado = .cargando
    public private(set) var hechas: Set<Int> = []
    public var filtro: Dificultad?

    private let repo: any Repositorio

    public init(repo: any Repositorio) { self.repo = repo }

    public var visibles: [Ruta] {
        guard case .lista(let rutas) = estado else { return [] }
        return rutas.filter { filtro == nil || $0.dificultad == filtro }
    }

    public func ruta(_ id: Int) -> Ruta? {
        guard case .lista(let rutas) = estado else { return nil }
        return rutas.first { $0.id == id }
    }

    public func refrescar() async {
        do { estado = .lista(try await repo.rutas()) }
        catch is CancellationError { }           // la pantalla se cerró: no es un fallo
        catch { estado = .fallo("No se han podido cargar las rutas") }
    }

    public func marcar(_ ruta: Ruta) {
        if hechas.remove(ruta.id) == nil { hechas.insert(ruta.id) }
    }
}
