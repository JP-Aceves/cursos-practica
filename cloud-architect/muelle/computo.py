"""Máquina, contenedor o función: cuánto cuesta cada una según el tráfico."""
import math

HORAS_MES = 730
# Precios de lista en dólares, Virginia, vistos el 22 dic 2026. Son para comparar formas, no para presupuestar.
FUNCION_GBS, FUNCION_MILLON = 0.0000166667, 0.20
VCPU_HORA, GB_HORA = 0.04048, 0.004445          # contenedor sin servidor propio
MAQUINA_HORA = 0.0416                           # 2 vCPU y 4 GB

def funcion(pedidos, segundos, gb=1.0):
    """Se paga lo que se usa. Con cero pedidos, cero."""
    return pedidos * segundos * gb * FUNCION_GBS + pedidos / 1e6 * FUNCION_MILLON

def contenedor(copias, vcpu=0.5, gb=1.0):
    """Se paga encendido, atienda o no."""
    return copias * HORAS_MES * (vcpu * VCPU_HORA + gb * GB_HORA)

def maquina(copias):
    return copias * HORAS_MES * MAQUINA_HORA

def cruce(segundos, copias=2, gb=1.0):
    """Pedidos al mes a partir de los cuales gana el contenedor."""
    return contenedor(copias) / (funcion(1e6, segundos, gb) / 1e6)

def main():
    print(f"dos contenedores: {contenedor(2):.1f} $/mes; dos máquinas: {maquina(2):.1f}")
    print("\npedidos/mes   función   2 contenedores   (0,2 s y 1 GB)")
    for n in (30_000, 300_000, 3_000_000, 10_000_000, 30_000_000):
        print(f"{n:>11}{funcion(n, 0.2):>10.1f}{contenedor(2):>17.1f}")
    print()
    for s in (0.05, 0.2, 1.0):
        print(f"con {s} s por pedido se cruzan en {cruce(s) / 1e6:.1f} millones al mes, {cruce(s) / 30 / 86400:.1f} por segundo de media")
    print(f"\nel pico: 40 por segundo a 1,5 s son {math.ceil(40 * 1.5)} funciones a la vez")

if __name__ == "__main__":
    main()
