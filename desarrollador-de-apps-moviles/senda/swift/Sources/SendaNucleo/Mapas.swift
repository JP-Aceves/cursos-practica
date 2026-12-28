import Foundation

public typealias Descarga = @Sendable (Int) async throws -> Data

/// La primera versión: parece correcta y descarga de más.
public actor MapasIngenuo {
    private var guardados: [Int: Data] = [:]
    private let descargar: Descarga
    public init(descargar: @escaping Descarga) { self.descargar = descargar }

    public func mapa(_ id: Int) async throws -> Data {
        if let dato = guardados[id] { return dato }
        let nuevo = try await descargar(id)      // aquí el actor deja pasar a otros
        guardados[id] = nuevo
        return nuevo
    }
}

/// Guarda la tarea en curso: quien llega después espera a la misma.
public actor Mapas {
    private var tareas: [Int: Task<Data, any Error>] = [:]
    private let descargar: Descarga
    public init(descargar: @escaping Descarga) { self.descargar = descargar }

    public func mapa(_ id: Int) async throws -> Data {
        if let enCurso = tareas[id] { return try await enCurso.value }
        let descargar = self.descargar
        let tarea = Task { try await descargar(id) }
        tareas[id] = tarea
        do { return try await tarea.value }
        catch { tareas[id] = nil; throw error }  // un fallo no se guarda
    }
}

public func descargarTodos(_ ids: [Int], con mapas: Mapas) async throws -> [Int: Int] {
    try await withThrowingTaskGroup(of: (Int, Int).self) { grupo in
        for id in ids { grupo.addTask { (id, try await mapas.mapa(id).count) } }
        var bytes: [Int: Int] = [:]
        for try await (id, n) in grupo { bytes[id] = n }
        return bytes
    }
}
