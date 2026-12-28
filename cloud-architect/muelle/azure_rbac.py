"""Azure decide con dos preguntas: ¿tienes el permiso? y ¿puede quedar así el recurso?"""
from fnmatch import fnmatchcase

GRUPO = "/providers/Microsoft.Management/managementGroups/muelle"
PROD, PRUEBAS = "/subscriptions/prod", "/subscriptions/pruebas"
PADRES = {PROD: GRUPO, PRUEBAS: GRUPO}
ROLES = {
    "Lector": {"si": ["*/read"], "salvo": []},
    "Colaborador": {"si": ["*"], "salvo": ["Microsoft.Authorization/*/Write", "Microsoft.Authorization/*/Delete"]},
    "Propietario": {"si": ["*"], "salvo": []},
}
ASIGNACIONES = [("elisa", "Lector", GRUPO), ("equipo", "Colaborador", PRUEBAS), ("equipo", "Lector", PROD),
                ("equipo", "Colaborador", f"{PROD}/resourceGroups/tienda"), ("jefa", "Propietario", GRUPO)]
REGLAS = [(GRUPO, "Microsoft.Storage/storageAccounts/write", lambda r: r.get("region") in ("spaincentral", None), "solo en España"),
          (PROD, "Microsoft.Storage/storageAccounts/write", lambda r: not r.get("publico"), "nada público en producción")]

def encima(recurso):
    """El recurso, su grupo, su suscripción y su grupo de administración."""
    partes = recurso.split("/")
    sitios = ["/".join(partes[:n]) for n in range(3, len(partes) + 1, 2)]
    return set(sitios) | {PADRES["/".join(partes[:3])]}

def permiso(quien, accion, recurso):
    """Basta con que un rol lo dé. Tener además otro más pequeño no quita nada."""
    casa = lambda lista: any(fnmatchcase(accion.lower(), p.lower()) for p in lista)
    return [rol for q, rol, sitio in ASIGNACIONES if q == quien and sitio in encima(recurso)
            and casa(ROLES[rol]["si"]) and not casa(ROLES[rol]["salvo"])]

def pedir(quien, accion, recurso, **como_queda):
    if not (por := permiso(quien, accion, recurso)):
        return "no: sin permiso"
    for sitio, cual, vale, nombre in REGLAS:
        if sitio in encima(recurso) and cual == accion and not vale(como_queda):
            return f"no: lo impide la regla «{nombre}»"
    return f"sí, por {por[0]}"

def main():
    crear, leer = "Microsoft.Storage/storageAccounts/write", "Microsoft.Storage/storageAccounts/read"
    dar = "Microsoft.Authorization/roleAssignments/Write"
    tienda, otro = f"{PROD}/resourceGroups/tienda", f"{PROD}/resourceGroups/pagos"
    for quien, accion, sitio, como in (
            ("elisa", leer, otro, {}), ("elisa", crear, otro, {}), ("equipo", crear, tienda, {"region": "spaincentral"}),
            ("equipo", crear, otro, {"region": "spaincentral"}), ("equipo", dar, tienda, {}),
            ("equipo", crear, tienda, {"region": "spaincentral", "publico": True}),
            ("jefa", crear, tienda, {"region": "eastus"}), ("jefa", dar, tienda, {})):
        que = {crear: "crear almacén", leer: "leer almacén", dar: "dar permisos"}[accion]
        detalle = como.get("region", "") + (", público" if como.get("publico") else "")
        print(f"{quien:<8}{que:<15}{sitio.split('/')[-1]:<8}{detalle:<23}{pedir(quien, accion, sitio, **como)}")

if __name__ == "__main__":
    main()
