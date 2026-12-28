"""Una factura de tres meses con las columnas de FOCUS, y las cinco preguntas que se le hacen."""
import csv
import random
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

FICHERO = Path("datos/factura.csv")
# servicio, entorno, equipo, dólares al día
LINEAS = [("Contenedores", "prod", "tienda", 4.1), ("Contenedores", "pruebas", "tienda", 3.9), ("Base relacional", "prod", "tienda", 3.2),
          ("Salida de red (NAT)", "prod", "plataforma", 2.9), ("Salida de red (NAT)", "pruebas", "plataforma", 2.2),
          ("Registros", "prod", "", 2.6), ("Discos", "", "", 1.1), ("Almacenamiento", "prod", "tienda", 0.4),
          ("Balanceador", "prod", "plataforma", 0.7), ("Direcciones públicas", "", "", 0.6), ("Máquina suelta", "", "", 1.8)]

def generar(dias=92, semilla=0):
    azar = random.Random(semilla)
    FICHERO.parent.mkdir(exist_ok=True)
    with FICHERO.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["ChargePeriodStart", "ServiceName", "Tag_entorno", "Tag_equipo", "BilledCost"])
        for d in range(dias):
            dia = date(2027, 5, 1) + timedelta(d)
            for servicio, entorno, equipo, base in LINEAS:
                coste = base * azar.uniform(0.95, 1.05) * (1 + 0.004 * d if servicio == "Registros" else 1)
                if servicio == "Registros" and dia >= date(2027, 7, 12):
                    coste *= 4                       # alguien dejó encendido el detalle
                w.writerow([dia, servicio, entorno, equipo, round(coste, 4)])

def leer():
    with FICHERO.open() as f:
        return [r | {"BilledCost": float(r["BilledCost"])} for r in csv.DictReader(f)]

def por(filas, columna):
    total = defaultdict(float)
    for r in filas:
        total[r[columna] or "sin dueño"] += r["BilledCost"]
    return dict(sorted(total.items(), key=lambda x: -x[1]))

def saltos(filas, servicio, ventana=7, veces=1.5):
    """Primer día que un servicio cuesta más de vez y media su semana anterior."""
    dias = sorted((r["ChargePeriodStart"], r["BilledCost"]) for r in filas if r["ServiceName"] == servicio)
    for i in range(ventana, len(dias)):
        media = sum(c for _, c in dias[i - ventana:i]) / ventana
        if dias[i][1] > veces * media:
            return dias[i][0], media, dias[i][1]
    return None

def main():
    generar()
    filas = leer()
    meses = defaultdict(float)
    for r in filas:
        meses[r["ChargePeriodStart"][:7]] += r["BilledCost"]
    print("por mes:   ", {m: round(c) for m, c in meses.items()})
    julio = [r for r in filas if r["ChargePeriodStart"].startswith("2027-07")]
    todo = sum(r["BilledCost"] for r in julio)
    for columna in ("ServiceName", "Tag_entorno", "Tag_equipo"):
        print(columna)
        for k, c in list(por(julio, columna).items())[:6]:
            print(f"   {k:<22}{c:>7.0f}{c / todo:>8.1%}")
    for s in {r["ServiceName"] for r in filas}:
        if salto := saltos(filas, s):
            print(f"salto en {s}: el {salto[0]}, de {salto[1]:.1f} a {salto[2]:.1f} al día")
    print(f"por reserva en julio: {todo / 31 / 900 * 100:.1f} céntimos con 900 al día")

if __name__ == "__main__":
    main()
