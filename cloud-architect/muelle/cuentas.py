"""Los números de una arquitectura, antes de dibujar ninguna caja."""
import math
import random

HORAS_MES = 730
PERDIDA_HORA = 1800          # lo que Muelle deja de vender por hora parada, en euros

def serie(*piezas):
    """Todas hacen falta: si cae una, cae el servicio."""
    return math.prod(piezas)

def paralelo(pieza, copias):
    """Basta con una. Solo vale si caen por separado."""
    return 1 - (1 - pieza) ** copias

def parada(disponible):
    """Horas caídas al mes."""
    return (1 - disponible) * HORAS_MES

def simular(p_zona, p_maquina, zonas, por_zona, horas=2_000_000, semilla=0):
    """Tira los dados hora a hora: cae la zona entera, o cae cada máquina por su cuenta."""
    azar, vivas = random.Random(semilla), 0
    for _ in range(horas):
        vivas += any(azar.random() > p_zona and any(azar.random() > p_maquina for _ in range(por_zona)) for _ in range(zonas))
    return vivas / horas

def en_vuelo(por_segundo, segundos):
    """Ley de Little: cuántas peticiones hay dentro a la vez."""
    return por_segundo * segundos

def tareas(por_segundo, segundos, por_tarea, colchon=0.6):
    """Cuántas copias hacen falta sin pasar del 60 % de cada una."""
    return math.ceil(en_vuelo(por_segundo, segundos) / (por_tarea * colchon))

def main():
    print("Disponibilidad                          %        horas/mes   euros/mes")
    casos = {"una máquina": 0.995, "dos máquinas, si fueran independientes": paralelo(0.995, 2),
             "web 99,99 + base 99,95 + pagos 99,9": serie(0.9999, 0.9995, 0.999),
             "lo mismo, con los pagos en una cola": serie(0.9999, 0.9995)}
    for nombre, d in casos.items():
        print(f"{nombre:<40}{d * 100:<9.4f}{parada(d):>8.2f}{parada(d) * PERDIDA_HORA:>12.0f}")
    print("\nDos máquinas, con una zona que cae el 0,2 % del tiempo y máquinas que caen el 0,3 %")
    for texto, z, m in (("las dos en la misma zona", 1, 2), ("una en cada zona", 2, 1)):
        d = simular(0.002, 0.003, z, m)
        print(f"{texto:<40}{d * 100:<9.4f}{parada(d):>8.2f}")
    print("\nEl día que sale el verano: 40 pedidos por segundo")
    for s in (0.2, 1.5):
        print(f"{s} s por pedido: {en_vuelo(40, s):.0f} a la vez, {tareas(40, s, 20)} copias de 20 plazas")
    print(f"10 minutos de pico son {40 * 600} pedidos. Un día normal, 900")

if __name__ == "__main__":
    main()
