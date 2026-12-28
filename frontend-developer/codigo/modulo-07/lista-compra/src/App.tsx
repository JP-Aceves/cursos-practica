import { useState } from 'react'
import { Login } from './components/Login'
import { Lista } from './components/Lista'

export default function App() {
  const [usuario, setUsuario] = useState<string | null>(null)
  const [tema, setTema] = useState<'claro' | 'oscuro'>('claro')

  return (
    <div className="app" data-tema={tema}>
      <header>
        <h1>Lista de la compra</h1>
        <button type="button" aria-pressed={tema === 'oscuro'} onClick={() => setTema(tema === 'claro' ? 'oscuro' : 'claro')}>
          Modo oscuro
        </button>
      </header>
      <main>
        {usuario === null ? (
          <Login onEntrar={setUsuario} />
        ) : (
          <Lista usuario={usuario} onSalir={() => setUsuario(null)} />
        )}
      </main>
    </div>
  )
}
