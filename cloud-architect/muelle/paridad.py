"""Las mismas decisiones en dos nubes: dónde está escrita cada una, y cuáles faltan."""
import re
from pathlib import Path

INFRA = Path(__file__).parent / "infra"
DECISIONES = {
    "rangos que no se pisan": (r"10\.0\.0\.0/16|cidr", r"address_space"),
    "datos solo desde la app": (r"5432", r"5432"),
    "nadie sale si no se decide": (r"aws_nat_gateway", r"default_outbound_access_enabled += false"),
    "ficheros con versiones": (r"aws_s3_bucket_versioning", r"versioning_enabled += true"),
    "ficheros nunca públicos": (r"block_public_acls", r"allow_nested_items_to_be_public += false"),
    "la pieza entra sin clave": (r"aws_iam_role\"", r"azurerm_user_assigned_identity"),
    "todo dice de quién es": (r"default_tags", r"local\.comunes"),
    "la tabla no se borra sola": (r"deletion_protection_enabled", r"azurerm_cosmosdb_account"),
    "lo que falla se aparta": (r"redrive_policy", r"dead_lettering|azurerm_servicebus_queue"),
    "se despliega sin claves": (r"openid_connect_provider", r"federated_identity_credential"),
}

def texto(*carpetas):
    """Todo el Terraform propio, sin lo que se descarga."""
    return "\n".join(f.read_text() for c in carpetas for f in sorted((INFRA / c).rglob("*.tf")) if ".terraform" not in f.parts)

def comparar():
    aws, azure = texto("muelle", "modulos"), texto("azure")
    return {d: (bool(re.search(a, aws)), bool(re.search(z, azure))) for d, (a, z) in DECISIONES.items()}

def main():
    marca = {True: "sí", False: "falta"}
    r = comparar()
    print(f"{'':<28}{'AWS':<8}Azure")
    for decision, (a, z) in r.items():
        print(f"{decision:<28}{marca[a]:<8}{marca[z]}")
    print(f"\nescritas en AWS: {sum(a for a, _ in r.values())} de {len(r)}; en Azure: {sum(z for _, z in r.values())}")

if __name__ == "__main__":
    main()
