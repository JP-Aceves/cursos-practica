"""Dejar crear roles sin regalar la casa: el límite viaja con el rol."""
from politicas import AMPLIA, LIMITE, decidir

LIMITE_ARN = "arn:aws:iam::123456789012:policy/limite-equipo"
ROLES = "arn:aws:iam::123456789012:role/app-*"
SIN_CONDICION = {"Statement": [{"Sid": "CrearRoles", "Effect": "Allow", "Resource": ROLES,
                                "Action": ["iam:CreateRole", "iam:PutRolePolicy", "iam:PassRole"]}]}
CON_LIMITE = {"Statement": [
    {"Sid": "CrearConLimite", "Effect": "Allow", "Action": ["iam:CreateRole", "iam:PutRolePolicy"], "Resource": ROLES,
     "Condition": {"StringEquals": {"iam:PermissionsBoundary": LIMITE_ARN}}},
    {"Sid": "PasarSoloAContenedores", "Effect": "Allow", "Action": "iam:PassRole", "Resource": ROLES,
     "Condition": {"StringEquals": {"iam:PassedToService": "ecs-tasks.amazonaws.com"}}},
    {"Sid": "NadieQuitaElLimite", "Effect": "Deny", "Resource": "*",
     "Action": ["iam:DeleteRolePermissionsBoundary", "iam:CreatePolicyVersion", "iam:SetDefaultPolicyVersion"]}]}

def escalar(permisos, con_limite):
    """Crea un rol que puede con todo, se lo pone y prueba a hacer algo que no le toca."""
    rol = "arn:aws:iam::123456789012:role/app-informes"
    contexto = {"iam:PermissionsBoundary": LIMITE_ARN} if con_limite else {}
    if not decidir("iam:CreateRole", rol, permisos, contexto=contexto)[0]:
        return "no puede crear el rol"
    si, _ = decidir("iam:DeleteUser", "*", AMPLIA, limite=LIMITE if con_limite else None)
    return "crea un rol y ya manda en todo" if si else "crea el rol, pero el límite lo para"

def main():
    print("permiso sin condición, rol sin límite: ", escalar(SIN_CONDICION, False))
    print("permiso con condición, rol sin límite: ", escalar(CON_LIMITE, False))
    print("permiso con condición, rol con límite: ", escalar(CON_LIMITE, True))
    for accion in ("iam:DeleteRolePermissionsBoundary", "iam:CreatePolicyVersion"):
        print(f"{accion}: {decidir(accion, LIMITE_ARN, CON_LIMITE)[1]}")

if __name__ == "__main__":
    main()
