from pathlib import Path
from typing import Any

import pytest

from ventanilla.agente.herramientas import Resultado
from ventanilla.agente.permisos import con_permiso, ruta_segura


def test_sin_permiso_no_se_ejecuta() -> None:
    hechas: list[str] = []

    def ejecutar(nombre: str, args: dict[str, Any], llamada: str) -> Resultado:
        hechas.append(nombre)
        return Resultado("ok")

    guardado = con_permiso(ejecutar, {"solicitud_anular"}, lambda nombre, args: False)
    assert guardado("solicitud_anular", {"solicitud_id": "SOL-0012"}, "a").error
    assert not guardado("solicitud_buscar", {}, "b").error
    assert hechas == ["solicitud_buscar"]


@pytest.mark.parametrize("mala", ["../fuera.txt", "/etc/passwd", "enlace/x"])
def test_no_se_sale_de_la_carpeta(tmp_path: Path, mala: str) -> None:
    (tmp_path / "dentro").mkdir()
    (tmp_path / "dentro" / "enlace").symlink_to("/tmp")
    with pytest.raises(PermissionError):
        ruta_segura(tmp_path / "dentro", mala)


def test_una_ruta_normal_vale(tmp_path: Path) -> None:
    assert ruta_segura(tmp_path, "notas/a.txt") == tmp_path.resolve() / "notas" / "a.txt"
