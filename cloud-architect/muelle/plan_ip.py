"""El plan de direcciones: que nada se pise y que quepa lo que viene."""
from ipaddress import ip_network
from itertools import combinations

RESERVADAS = 5               # las que se queda AWS en cada subred
PLAN = {"prod": "10.0.0.0/16", "pruebas": "10.1.0.0/16", "herramientas": "10.2.0.0/16", "oficina": "192.168.0.0/24"}
CAPAS = {"publica": 0, "app": 10, "datos": 20}

def choques(plan):
    """Parejas de redes que comparten direcciones."""
    redes = {n: ip_network(b) for n, b in plan.items()}
    return [(a, b) for a, b in combinations(redes, 2) if redes[a].overlaps(redes[b])]

def subredes(bloque, zonas=2, bits=8):
    """Las mismas que calcula cidrsubnet() en Terraform."""
    trozos = list(ip_network(bloque).subnets(prefixlen_diff=bits))
    return {f"{capa}-{'abc'[z]}": trozos[base + z] for capa, base in CAPAS.items() for z in range(zonas)}

def caben(red):
    return red.num_addresses - RESERVADAS

def main():
    print("choques en el plan:", choques(PLAN) or "ninguno")
    print("si compramos una naviera con 10.0.0.0/20:", choques(PLAN | {"naviera": "10.0.0.0/20"}))
    for nombre, red in subredes(PLAN["prod"]).items():
        print(f"{nombre:<10} {str(red):<15} {caben(red)} útiles")
    for prefijo in (28, 26, 24, 22):
        red = ip_network(f"10.0.0.0/{prefijo}")
        print(f"/{prefijo}: {red.num_addresses} direcciones, {caben(red)} útiles, {RESERVADAS / red.num_addresses:.1%} perdidas")
    # Un despliegue duplica las copias un momento: las nuevas arrancan antes de quitar las viejas.
    print("copias con dirección propia en el pico, desplegando:", 40 * 2, "→ en una /26 por zona caben", caben(ip_network("10.0.0.0/26")))

if __name__ == "__main__":
    main()
