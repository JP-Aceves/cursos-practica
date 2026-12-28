"""¿Se nota que alguien estuvo en el entrenamiento?"""

import numpy as np
from sklearn.ensemble import RandomForestClassifier

from puente.criba import entrenar, puntuar
from puente.datos import RASGOS, cargar, partir


def acierta_el_curioso(dentro, fuera) -> float:
    """50 % es echarlo a suertes. Mira lo seguro que está el modelo."""
    medio = np.median(np.concatenate([dentro, fuera]))
    return float(((dentro > medio).mean() + (fuera <= medio).mean()) / 2)


def seguridad(p, y) -> np.ndarray:
    """Qué probabilidad le da a lo que pasó de verdad."""
    return np.where(y, p, 1 - p)


if __name__ == "__main__":
    dentro, fuera = partir(cargar(), parte=0.5)
    y_d, y_f = dentro["llamada"], fuera["llamada"]
    casos = {
        "bosque sin límite": RandomForestClassifier(
            200, n_jobs=-1, random_state=0
        ),
        "bosque, hojas de 50": RandomForestClassifier(
            200, min_samples_leaf=50, n_jobs=-1, random_state=0
        ),
    }
    for nombre, m in casos.items():
        m.fit(dentro[RASGOS].astype(float), y_d)
        a = seguridad(
            m.predict_proba(dentro[RASGOS].astype(float))[:, 1], y_d
        )
        b = seguridad(
            m.predict_proba(fuera[RASGOS].astype(float))[:, 1], y_f
        )
        print(f"{nombre:20} {acierta_el_curioso(a, b):.1%}")
    m = entrenar(dentro, "1")
    a, b = (
        seguridad(puntuar(m, dentro), y_d),
        seguridad(puntuar(m, fuera), y_f),
    )
    print(f"{'Criba, regresión':20} {acierta_el_curioso(a, b):.1%}")
