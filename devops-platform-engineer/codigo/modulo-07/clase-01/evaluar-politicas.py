"""Modelo reducido de la evaluación de políticas de IAM, para el ejercicio 2.

NO es el evaluador de AWS ni el simulador de políticas: es un ejercicio del curso que escribe como
reglas el orden de la documentación (Policy evaluation logic y Cross-account policy evaluation
logic): Deny explícito, SCP, política del recurso, política de identidad, límite de permisos y
política de sesión. No cubre RCP, condiciones, comodines, la delegación al root de la cuenta, los
usuarios federados ni las políticas que exigen un Allow propio (confianza de un rol, claves de KMS).
Sirve para comprobar tu predicción antes de usar el simulador de políticas de verdad.
"""
from dataclasses import dataclass


@dataclass
class Caso:
    nombre: str
    cuenta_cruzada: bool = False
    identidad_permite: bool = False
    recurso_permite: bool = False
    recurso_nombra: str = "rol"  # a quién nombra el recurso: "rol", o "usuario o sesión"
    limite: str = "no hay"       # "no hay", "permite" o "no incluye la acción"
    sesion: str = "no hay"       # política de sesión: "no hay", "permite" o "no incluye la acción"
    scp: str = "no hay"          # "no hay", "permite" o "no incluye la acción"
    deny: str = ""               # "", "identidad", "recurso" o "scp"


NO = "no incluye la acción"


def decide(c: Caso) -> str:
    if c.deny:
        return "Deny"                      # un Deny explícito gana siempre
    if c.scp == NO:
        return "Deny"                      # la SCP solo recorta: se mira antes que cualquier Allow
    recortes = c.limite != NO and c.sesion != NO
    if c.cuenta_cruzada:
        # Se evalúan las dos cuentas y las dos tienen que permitir.
        return "Allow" if c.identidad_permite and recortes and c.recurso_permite else "Deny"
    # Misma cuenta: un recurso que te nombra a ti (usuario o sesión) decide solo,
    # sin que el límite ni la política de sesión lo recorten.
    if c.recurso_permite and c.recurso_nombra == "usuario o sesión":
        return "Allow"
    # Si nombra al rol, o permite la identidad, el límite y la sesión sí recortan.
    return "Allow" if (c.identidad_permite or c.recurso_permite) and recortes else "Deny"


CASOS = [
    (Caso("1 · Solo la política de identidad permite", identidad_permite=True), "Allow"),
    (Caso("2 · Nada permite"), "Deny"),
    (Caso("3 · Solo la política del recurso permite (misma cuenta)", recurso_permite=True), "Allow"),
    (Caso("4 · Identidad permite y otra sentencia de identidad niega", identidad_permite=True, deny="identidad"), "Deny"),
    (Caso("5 · Identidad permite y la política del recurso niega", identidad_permite=True, deny="recurso"), "Deny"),
    (Caso("6 · Identidad permite y el límite no incluye la acción", identidad_permite=True, limite=NO), "Deny"),
    (Caso("7 · Identidad permite y el límite la incluye", identidad_permite=True, limite="permite"), "Allow"),
    (Caso("8 · Identidad permite y la SCP no incluye la acción", identidad_permite=True, scp=NO), "Deny"),
    (Caso("9 · La SCP permite pero ninguna identidad lo hace", scp="permite"), "Deny"),
    (Caso("10 · Otra cuenta: solo permite la identidad", cuenta_cruzada=True, identidad_permite=True), "Deny"),
    (Caso("11 · Otra cuenta: permiten identidad y recurso", cuenta_cruzada=True, identidad_permite=True, recurso_permite=True), "Allow"),
    (Caso("12 · Otra cuenta: permiten las dos y la identidad niega", cuenta_cruzada=True, identidad_permite=True, recurso_permite=True, deny="identidad"), "Deny"),
    (Caso("13 · Identidad permite y la política de sesión no la incluye", identidad_permite=True, sesion=NO), "Deny"),
    (Caso("14 · El recurso permite al rol y el límite no la incluye", recurso_permite=True, limite=NO), "Deny"),
    (Caso("15 · El recurso permite a la sesión y el límite no la incluye", recurso_permite=True, recurso_nombra="usuario o sesión", limite=NO), "Allow"),
]

if __name__ == "__main__":
    fallos = 0
    for caso, esperado in CASOS:
        obtenido = decide(caso)
        marca = "ok  " if obtenido == esperado else "MAL "
        fallos += obtenido != esperado
        print(f"{marca}{caso.nombre:<62} {obtenido}")
    raise SystemExit(1 if fallos else 0)
