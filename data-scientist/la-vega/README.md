# La Vega · práctica del curso Data Scientist

Datos inventados, con la verdad escrita en los generadores. Python 3.13 o superior.

```bash
uv sync
uv run python todo.py                 # clientes: de los datos crudos a la lista de llamadas
uv run python generar_experimento.py  # módulo 03
uv run python generar_demanda.py      # módulos 03 y 05
uv run python generar_comentarios.py  # módulo 05
uv run pytest
```

| Módulo | Ficheros |
|---|---|
| 01 | generar_clientes, limpiar, consultas, explorar |
| 02 | azar, intervalos, contraste, potencia, recta |
| 03 | generar_experimento, disenar, analizar, causa, generar_demanda, antes_despues |
| 04 | tabla, fuga, logistica, arboles, ajustar, decidir |
| 05 | grupos, generar_comentarios, comentarios, series, prever |
| 06 | entrenar, puntuar, todo, privacidad, tests/ |
| 07 | prueba_llamada |
