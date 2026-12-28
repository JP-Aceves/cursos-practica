"""Unir redes: quién llega a quién y cuánto cuesta cada forma de unirlas."""
from itertools import combinations

HORAS_MES = 730
# Precios de lista en dólares, región de Estados Unidos, vistos el 22 dic 2026. Cambian: míralos antes de usarlos.
NAT_HORA, NAT_GB = 0.045, 0.045
PUERTA_HORA, PUERTA_GB = 0.01, 0.01        # punto de acceso privado de pago, por zona
CENTRO_HORA, CENTRO_GB = 0.05, 0.02        # Transit Gateway, por red enganchada

def se_llegan(a, b, parejas):
    """Entre redes emparejadas solo vale la unión directa: nadie hace de puente."""
    return (a, b) in parejas or (b, a) in parejas

def uniones(n):
    """Parejas para que todas se vean con todas."""
    return n * (n - 1) // 2

def nat(gb, zonas=2):
    return zonas * NAT_HORA * HORAS_MES + gb * NAT_GB

def puerta(gb, zonas=2):
    return zonas * PUERTA_HORA * HORAS_MES + gb * PUERTA_GB

def centro(redes, gb):
    return redes * CENTRO_HORA * HORAS_MES + gb * CENTRO_GB

def main():
    parejas = {("pruebas", "herramientas"), ("herramientas", "prod")}
    for a, b in combinations(("prod", "pruebas", "herramientas"), 2):
        print(f"{a} con {b}: {'sí' if se_llegan(a, b, parejas) else 'no'}")
    print("\nredes  parejas  centro, sin tráfico ($/mes)")
    for n in (3, 5, 10, 20):
        print(f"{n:>5}{uniones(n):>9}{centro(n, 0):>12.0f}")
    print("\nGB al mes  por el NAT que ya tienes  por una puerta privada nueva")
    for gb in (100, 417, 1000, 5000):
        print(f"{gb:>9}{gb * NAT_GB:>26.1f}{puerta(gb):>30.1f}")
    print(f"\nse cruzan en {2 * PUERTA_HORA * HORAS_MES / (NAT_GB - PUERTA_GB):.0f} GB al mes")
    print(f"dos NAT parados: {nat(0):.1f} $/mes; uno: {nat(0, 1):.1f}")

if __name__ == "__main__":
    main()
