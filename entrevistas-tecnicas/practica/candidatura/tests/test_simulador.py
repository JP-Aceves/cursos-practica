import json
from pathlib import Path

import pytest

from simulador import apuntar, corregir, ejecutar

CASO = {"entrada": "2\n3 4\n", "salida": "7"}


@pytest.fixture
def carpeta(tmp_path: Path) -> Path:
    datos = {"patron": "conteo", "visibles": [CASO],
             "ocultos": [{"entrada": "0\n", "salida": "0"}]}
    (tmp_path / "casos.json").write_text(json.dumps(datos))
    return tmp_path


def escribir(carpeta: Path, codigo: str) -> Path:
    ruta = carpeta / "solucion.py"
    ruta.write_text(codigo)
    return ruta


SUMA = "print(sum(map(int, open(0).read().split()[1:])))"


@pytest.mark.parametrize("codigo, estado", [
    (SUMA, "bien"),
    ("print(8)", "mal"),
    ("print(1 / 0)", "error"),
    ("while True: pass", "tiempo"),
])
def test_estados(carpeta, codigo, estado):
    assert ejecutar(escribir(carpeta, codigo), CASO, limite=0.5).estado == estado


def test_los_ocultos_solo_al_enviar(carpeta):
    escribir(carpeta, "print(7)")
    assert corregir(carpeta, enviar=False) == (1, 1)
    assert corregir(carpeta, enviar=True) == (1, 2)


def test_no_ensena_la_salida_de_los_ocultos(carpeta, capsys):
    escribir(carpeta, "print(7)")
    corregir(carpeta, enviar=True)
    assert "esperaba" not in capsys.readouterr().out


def test_la_cabecera_se_escribe_una_vez(tmp_path):
    registro = tmp_path / "r.csv"
    apuntar(["2026-12-22", "x", "conteo", 12, 8, 10], registro)
    apuntar(["2026-12-23", "y", "conteo", 9, 10, 10], registro)
    assert len(registro.read_text().splitlines()) == 3
