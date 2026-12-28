from datetime import date

from informe import por_patron, repasos

HOY = date(2026, 12, 22)


def fila(problema, fecha, pasados, patron="ventana", minutos=20):
    return {"problema": problema, "fecha": fecha, "pasados": str(pasados),
            "casos": "10", "patron": patron, "minutos": str(minutos)}


def test_lo_mas_flojo_va_primero():
    filas = [fila("a", "2026-12-01", 10), fila("b", "2026-12-01", 4, "pila")]
    assert [p[0] for p in por_patron(filas)] == ["pila", "ventana"]


def test_lo_fallado_vuelve_a_los_dos_dias():
    assert repasos([fila("a", "2026-12-20", 6)], HOY) == ["a"]
    assert repasos([fila("a", "2026-12-21", 6)], HOY) == []


def test_dos_aciertos_seguidos_esperan_una_semana():
    filas = [fila("a", "2026-12-10", 10), fila("a", "2026-12-16", 10)]
    assert repasos(filas, HOY) == []
    assert repasos(filas, date(2026, 12, 23)) == ["a"]


def test_un_fallo_vuelve_a_empezar():
    filas = [fila("a", "2026-12-01", 10), fila("a", "2026-12-19", 3)]
    assert repasos(filas, HOY) == ["a"]
