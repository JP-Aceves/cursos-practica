"""Prometer gasto a cambio de descuento: cuánto prometer."""
import math

DESCUENTO = 0.30             # supuesto del ejercicio; el tuyo sale de la consola

def uso(hora):
    """Copias encendidas a cada hora del mes: dos de noche, hasta seis de día, más en el pico de los lunes."""
    h, dia = hora % 24, hora // 24
    return 2 + (round(4 * math.sin(math.pi * (h - 8) / 14)) if 8 <= h <= 22 else 0) + (6 if dia % 7 == 0 and h == 10 else 0)

HORAS = [uso(h) for h in range(730)]

def coste(prometidas, descuento=DESCUENTO, horas=HORAS):
    """Lo prometido se paga siempre, se use o no. Lo que pase de ahí, a precio normal. En copias por hora."""
    return sum(prometidas * (1 - descuento) + max(0, u - prometidas) for u in horas)

def mejor(descuento=DESCUENTO, horas=HORAS):
    return min(range(max(horas) + 1), key=lambda p: coste(p, descuento, horas))

def main():
    base = coste(0)
    print("prometidas  cuesta  ahorro  aprovechado")
    for p in range(0, 9):
        usado = sum(min(u, p) for u in HORAS) / (p * len(HORAS)) if p else 1
        print(f"{p:>10}{coste(p):>8.0f}{1 - coste(p) / base:>8.1%}{usado:>10.0%}")
    print("lo mejor:", mejor(), "| la media:", round(sum(HORAS) / len(HORAS), 1), "| el pico:", max(HORAS))
    mitad = [u / 2 for u in HORAS]
    print(f"si el uso baja a la mitad y habías prometido {mejor()}: {coste(mejor(), horas=mitad) / coste(0, horas=mitad) - 1:+.1%}")
    print(f"apagar pruebas de noche y en fin de semana: {1 - 12 * 5 / (24 * 7):.0%} de horas menos")

if __name__ == "__main__":
    main()
