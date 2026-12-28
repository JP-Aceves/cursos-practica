from pathlib import Path

import pandas as pd
import pytest
import yaml

from compas import datos, generar, modelo

HOY = "2026-06-29"


@pytest.fixture(scope="session")
def mundo() -> tuple[pd.DataFrame, pd.DataFrame]:
    return generar.generar(socios=6000, semilla=1)


@pytest.fixture(scope="session")
def tablas(mundo) -> tuple[pd.DataFrame, pd.DataFrame]:
    fotos, bajas = mundo
    t = datos.etiquetar(
        fotos[fotos.semana <= HOY], bajas[bajas.fecha_baja <= HOY], HOY, 30
    )
    return datos.partir(t, semanas=4, plazo=30)


@pytest.fixture(scope="session")
def entrenado(tablas):
    return modelo.entrenar(
        tablas[0], yaml.safe_load(Path("params.yaml").read_text())["modelo"]
    )
