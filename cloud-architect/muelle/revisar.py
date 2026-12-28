"""Lee un plan de Terraform y dice qué no pasaría una revisión.

terraform plan -out plan && terraform show -json plan > plan.json     (o el estado, después de aplicar)
"""
import json
import sys


def recursos(modulo):
    yield from modulo.get("resources", [])
    for hijo in modulo.get("child_modules", []):
        yield from recursos(hijo)

def abierta(v):
    return v.get("cidr_ipv4") == "0.0.0.0/0" and v.get("from_port") != 443

def amplia(v):
    return any("*" in (f["Action"], f["Resource"]) for f in json.loads(v["policy"])["Statement"] if f["Effect"] == "Allow")

def sin_etiquetas(v):
    return "tags_all" in v and not {"proyecto", "entorno", "equipo"} <= set(v["tags_all"] or {})

# pilar, tipo de recurso, campo que mira, qué está mal, cómo se dice
REGLAS = [
    ("seguridad", "aws_vpc_security_group_ingress_rule", "cidr_ipv4", abierta, "abierta a internet y no es la 443"),
    ("seguridad", "aws_iam_role_policy", "policy", amplia, "permiso con asterisco"),
    ("fiabilidad", "aws_dynamodb_table", "point_in_time_recovery", lambda v: not v["point_in_time_recovery"][0]["enabled"], "sin vuelta atrás"),
    ("fiabilidad", "aws_dynamodb_table", "deletion_protection_enabled", lambda v: not v["deletion_protection_enabled"], "se puede borrar"),
    ("fiabilidad", "aws_sqs_queue", "redrive_policy",
     lambda v: not v.get("redrive_policy") and "fallidos" not in v["name"], "cola sin fallidos"),
    ("operación", None, "tags_all", sin_etiquetas, "sin las tres etiquetas"),
]

def revisar(datos):
    """Devuelve cuántos recursos hay, las faltas y lo que el plan todavía no sabe."""
    todos = list(recursos((datos.get("planned_values") or datos["values"])["root_module"]))
    por_saber = {c["address"]: c["change"].get("after_unknown") or {} for c in datos.get("resource_changes", [])}
    faltas, dudas = [], []
    for r in todos:
        for pilar, tipo, campo, mal, texto in REGLAS:
            if tipo not in (None, r["type"]):
                continue
            if por_saber.get(r["address"], {}).get(campo) is True:
                dudas.append((r["address"], campo))
            elif mal(r["values"]):
                faltas.append((pilar, r["address"], texto))
    salidas = sum(r["type"] == "aws_nat_gateway" for r in todos)
    zonas = len({r["values"]["availability_zone"] for r in todos if r["type"] == "aws_subnet"})
    if 0 < salidas < zonas:
        faltas.append(("fiabilidad", "red", f"{zonas} zonas y {salidas} salida: si cae esa zona, nadie sale"))
    return len(todos), faltas, dudas

def main():
    with open(sys.argv[1]) as f:
        total, faltas, dudas = revisar(json.load(f))
    print(f"{total} recursos, {len(faltas)} faltas, {len(dudas)} por saber")
    for pilar, donde, texto in faltas:
        print(f"  {pilar:<11}{donde:<42}{texto}")
    for donde, campo in dudas:
        print(f"  por saber  {donde:<55}{campo}")
    return 1 if faltas else 0

if __name__ == "__main__":
    sys.exit(main())
