# Escribe las páginas de prueba de la bfcache y de la carga especulativa.
def pagina(titulo, script, cuerpo=''):
    return f'''<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{titulo}</title>
  <link rel="icon" href="data:,">
</head>
<body>
  <h1>{titulo}</h1>
  <a href="otra.html">Ir a otra página</a>
  <output id="estado">cargada</output>{cuerpo}
  <script>
{script}
  </script>
</body>
</html>
'''

refrescar = "    function refrescarCarrito() {\n      document.querySelector('#estado').textContent = 'carrito refrescado';\n    }\n"
bien = '''    let canal = new BroadcastChannel('carrito');

    addEventListener('pagehide', () => canal.close()); // nunca 'unload'

    addEventListener('pageshow', (e) => {
      if (!e.persisted) return;            // carga normal
      canal = new BroadcastChannel('carrito');
      refrescarCarrito();                  // el contenido puede estar viejo
    });
'''
open('bf-ok.html', 'w').write(pagina('Carrito', refrescar + '\n' + bien))
open('bf-nostore.html', 'w').write(pagina('Carrito', refrescar + '\n' + bien))
open('bf-unload.html', 'w').write(pagina('Carrito', refrescar + '\n' + bien + "\n    addEventListener('unload', () => {});\n"))
open('bf-canal.html', 'w').write(pagina('Carrito', refrescar + "\n    const canal = new BroadcastChannel('carrito');\n"))
open('otra.html', 'w').write(pagina('Otra página', '    // sin nada'))

# Carga especulativa: la página de partida y la que se precarga.
reglas = '''  <script type="speculationrules">
  {
    "prerender": [
      { "where": { "selector_matches": "[data-especular=prerender]" }, "eagerness": "moderate" }
    ],
    "prefetch": [
      { "where": { "and": [
          { "href_matches": "/cursos/*" },
          { "not": { "selector_matches": "[data-especular=no]" } } ] },
        "eagerness": "moderate" }
    ]
  }
  </script>'''
open('especular.html', 'w').write('''<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Cursos</title>
  <link rel="icon" href="data:,">
''' + reglas + '''
</head>
<body>
  <h1>Cursos</h1>
  <p><a id="uno" href="/cursos/uno.html" data-especular="prerender">Curso uno (prerender)</a></p>
  <p><a id="dos" href="/cursos/dos.html">Curso dos (prefetch)</a></p>
  <p><a id="salir" href="/cursos/cerrar.html" data-especular="no">Cerrar sesión (excluido)</a></p>
</body>
</html>
''')
import os
os.makedirs('cursos', exist_ok=True)
for n in ['uno', 'dos', 'cerrar']:
    open(f'cursos/{n}.html', 'w').write(f'''<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>{n}</title><link rel="icon" href="data:,"></head>
<body><h1>Curso {n}</h1></body></html>
''')
