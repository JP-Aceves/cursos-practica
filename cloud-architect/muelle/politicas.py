"""Decide como AWS: lee las políticas y dice sí o no, con el porqué."""
from fnmatch import fnmatchcase


def lista(x):
    return x if isinstance(x, list) else [x]

def encaja(patrones, valor):
    """* es cualquier cosa y ? es una letra. Las acciones no distinguen mayúsculas."""
    return any(fnmatchcase(valor.lower(), p.lower()) for p in lista(patrones))

PRUEBAS = {
    "StringEquals": lambda dado, pedidos: dado in pedidos,
    "StringNotEquals": lambda dado, pedidos: dado not in pedidos,
    "StringLike": lambda dado, pedidos: dado is not None and any(fnmatchcase(dado, p) for p in pedidos),
    "Bool": lambda dado, pedidos: str(dado).lower() in pedidos,
}

def cumple(condiciones, contexto):
    """Todas a la vez. Si el dato no viene en la petición, StringEquals falla y StringNotEquals acierta."""
    return all(PRUEBAS[op](contexto.get(clave), lista(valor)) for op, claves in condiciones.items() for clave, valor in claves.items())

def aplica(frase, accion, recurso, contexto):
    acciones = encaja(frase["Action"], accion) if "Action" in frase else not encaja(frase["NotAction"], accion)
    return acciones and any(fnmatchcase(recurso, r) for r in lista(frase["Resource"])) and cumple(frase.get("Condition", {}), contexto)

def dice(politica, efecto, accion, recurso, contexto):
    return [f.get("Sid", "sin nombre") for f in politica["Statement"] if f["Effect"] == efecto and aplica(f, accion, recurso, contexto)]

def decidir(accion, recurso, identidad, scp=None, limite=None, contexto=None):
    """Un «no» escrito gana. Después, cada capa que exista tiene que decir que sí."""
    contexto = contexto or {}
    capas = {"la organización": scp, "el límite": limite, "el rol": identidad}
    for nombre, politica in capas.items():
        if politica and (quien := dice(politica, "Deny", accion, recurso, contexto)):
            return False, f"lo prohíbe {nombre}: {quien[0]}"
    for nombre, politica in capas.items():
        if politica and not dice(politica, "Allow", accion, recurso, contexto):
            return False, f"no lo permite {nombre}"
    return True, "permitido"

TABLA = "arn:aws:dynamodb:eu-south-2:123456789012:table/muelle-prod-reservas"
CUBO = "arn:aws:s3:::muelle-prod-billetes"
TRABAJADOR = {"Statement": [
    {"Sid": "Reservar", "Effect": "Allow", "Action": ["dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"], "Resource": TABLA},
    {"Sid": "DejarBillete", "Effect": "Allow", "Action": "s3:PutObject", "Resource": f"{CUBO}/billetes/*"}]}
AMPLIA = {"Statement": [{"Sid": "Todo", "Effect": "Allow", "Action": "*", "Resource": "*"}]}
BARRERAS = {"Statement": AMPLIA["Statement"] + [
    {"Sid": "NadieApagaLaAuditoria", "Effect": "Deny", "Action": ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail"], "Resource": "*"},
    {"Sid": "SoloEspana", "Effect": "Deny", "NotAction": ["iam:*", "sts:*", "organizations:*"], "Resource": "*",
     "Condition": {"StringNotEquals": {"aws:RequestedRegion": "eu-south-2"}}}]}
LIMITE = {"Statement": [{"Sid": "SoloDatos", "Effect": "Allow", "Action": ["dynamodb:*", "s3:*", "sqs:*"], "Resource": "*"}]}

def main():
    aqui, fuera = {"aws:RequestedRegion": "eu-south-2"}, {"aws:RequestedRegion": "us-east-1"}
    rastro = "arn:aws:cloudtrail:eu-south-2:123456789012:trail/muelle"
    casos = [
        ("trabajador", "dynamodb:PutItem", TABLA, TRABAJADOR, None, aqui),
        ("trabajador", "dynamodb:DeleteTable", TABLA, TRABAJADOR, None, aqui),
        ("trabajador", "s3:PutObject", f"{CUBO}/facturas/1.pdf", TRABAJADOR, None, aqui),
        ("administradora", "cloudtrail:StopLogging", rastro, AMPLIA, None, aqui),
        ("administradora", "ec2:RunInstances", "*", AMPLIA, None, fuera),
        ("administradora", "iam:CreateRole", "*", AMPLIA, None, fuera),
        ("con límite", "iam:CreateRole", "*", AMPLIA, LIMITE, aqui),
        ("con límite", "s3:PutObject", f"{CUBO}/billetes/1.pdf", AMPLIA, LIMITE, aqui)]
    for quien, accion, recurso, identidad, limite, contexto in casos:
        si, porque = decidir(accion, recurso, identidad, BARRERAS, limite, contexto)
        print(f"{quien:<16}{accion:<26}{'sí' if si else 'no':<4}{porque}")

if __name__ == "__main__":
    main()
