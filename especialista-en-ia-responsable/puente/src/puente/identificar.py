"""Sin nombre no es anónimo. Cuenta a cuántas personas se señala."""

import hashlib
import hmac
import os

from puente.datos import cargar

PISTAS = ["puesto", "edad", "sexo", "experiencia", "certificado"]


def solas(tabla, pistas) -> float:
    """Qué parte de la gente es la única con esas respuestas."""
    grupo = tabla.groupby(pistas, observed=True)["persona"]
    return float((grupo.transform("nunique") == 1).mean())


def seudonimo(persona, clave: bytes) -> str:
    """Mismo nombre, mismo código. Sin la clave no se puede rehacer."""
    return hmac.new(
        clave, str(persona).encode(), hashlib.sha256
    ).hexdigest()[:12]


if __name__ == "__main__":
    gente = cargar().drop_duplicates("persona")
    for n in range(1, len(PISTAS) + 1):
        print(f"{solas(gente, PISTAS[:n]):6.1%}", ", ".join(PISTAS[:n]))
    ancho = gente.assign(
        edad=gente["edad"] // 10 * 10,
        experiencia=gente["experiencia"].clip(upper=8) // 4,
    )
    print(
        f"{solas(ancho, PISTAS):6.1%} con décadas y tramos de cuatro años"
    )
    clave = os.environ.get("PUENTE_CLAVE", "solo-para-practicar").encode()
    print("100000 pasa a ser", seudonimo(100000, clave))
