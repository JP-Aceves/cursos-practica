"""Fabrica los datos de Cumbre: seis tiendas de montaña y una web, de enero de 2025 a noviembre de 2026."""
import csv
from datetime import date, datetime, timedelta
from pathlib import Path

import numpy as np

SEMILLA = 26
INICIO, FIN = date(2025, 1, 1), date(2026, 11, 30)
DATOS = Path("datos")

TIENDAS = [  # id, nombre, ciudad, zona, apertura, visitas al día, compran por cada 100
    (1, "Cumbre Madrid Centro", "Madrid", "Centro", date(2016, 3, 1), 190, 17),
    (2, "Cumbre Madrid Norte", "Madrid", "Centro", date(2019, 9, 1), 120, 18),
    (3, "Cumbre Zaragoza", "Zaragoza", "Norte", date(2018, 4, 1), 100, 19),
    (4, "Cumbre Granada", "Granada", "Sur", date(2020, 10, 1), 90, 20),
    (5, "Cumbre Valencia", "Valencia", "Este", date(2021, 5, 1), 105, 16),
    (6, "Cumbre Bilbao", "Bilbao", "Norte", date(2026, 3, 2), 125, 18),
    (7, "Cumbre Web", "Web", "Web", date(2018, 1, 1), 1500, 2.2),
]
CATEGORIAS = {  # precio medio con IVA, coste sobre el precio sin IVA, peso, devuelven en tienda, devuelven en la web
    "Calzado": (125, .56, 24, .05, .24),
    "Ropa": (78, .48, 34, .06, .17),
    "Mochilas": (88, .52, 12, .03, .06),
    "Escalada": (54, .60, 10, .02, .04),
    "Camping": (96, .62, 8, .03, .07),
    "Accesorios": (22, .42, 12, .02, .03),
}
ARTICULO = {"Calzado": "Bota", "Ropa": "Chaqueta", "Mochilas": "Mochila", "Escalada": "Arnés",
            "Camping": "Tienda de campaña", "Accesorios": "Bastón"}
MES = [.92, .80, .84, .90, .98, 1.05, 1.10, .95, .98, 1.02, 1.28, 1.42]
DIA = [.80, .78, .84, .92, 1.15, 1.55, .96]
CAMBIO = date(2026, 7, 1)      # ese día, cinco accesorios pasan a Escalada
MOVIDOS = {101, 104, 108, 113, 117}
BLACK = {date(2025, 11, 28), date(2025, 11, 29), date(2026, 11, 27), date(2026, 11, 28)}


def guardar(nombre, columnas, filas):
    with open(DATOS / f"{nombre}.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(columnas)
        w.writerows(filas)
    print(f"{nombre:14} {len(filas):>7}")


def productos(azar):
    filas, n = [], 0
    for categoria, (precio, coste, *_) in CATEGORIAS.items():
        for i in range(20):
            n += 1
            p = round(precio * azar.lognormal(0, .35)) - .05
            filas.append([n, f"{ARTICULO[categoria]} {i + 1:02}", categoria, p, round(p / 1.21 * coste * azar.uniform(.93, 1.07), 2)])
    return filas


def visitas_del_dia(azar, tienda, dia):
    _, nombre, _, _, apertura, base, _ = tienda
    web = nombre == "Cumbre Web"
    if dia < apertura or (not web and dia.weekday() == 6 and dia.month != 12):
        return 0
    ritmo = MES[dia.month - 1] * (1 if web else DIA[dia.weekday()])
    if web:
        ritmo *= 1 + .55 * (dia - INICIO).days / 365     # la web crece y trae mucha gente que solo mira
    elif dia.year == 2026:
        ritmo *= .94                                      # las tiendas de siempre pierden gente
    if dia in BLACK:
        ritmo *= 2.4
    return int(azar.poisson(base * ritmo))


def cliente_de(azar, tablas, tienda, dia, acumuladas):
    """Quién compra: alguien que vuelve, un cliente nuevo o nadie identificado."""
    web = tienda[0] == 7
    if not web and azar.random() >= .45:
        return None                                       # en tienda, menos de la mitad enseña la tarjeta
    if tablas["altas"] and azar.random() < min(.75, acumuladas[-1] / 95):
        return int(np.searchsorted(acumuladas, azar.random() * acumuladas[-1])) + 1
    cliente = len(tablas["clientes"]) + 1
    ciudad = tienda[2] if not web else azar.choice(["Madrid", "Barcelona", "Sevilla", "Zaragoza", "Bilbao"])
    tablas["clientes"].append([cliente, dia, ciudad, "web" if web else "tienda"])
    tablas["altas"].append((dia - INICIO).days)
    tablas["fuerza"].append(.30 if dia in BLACK else 1.0)  # quien llega por Black Friday vuelve menos
    return cliente


def descuento(web, dia):
    dto = .20 if dia in BLACK else (.15 if dia.month in (1, 7) else 0)
    if web and dia >= date(2026, 9, 1) and dia not in BLACK:
        dto = max(dto, .10)                               # descuento permanente de la web desde septiembre
    return dto


def anotar_lineas(azar, tablas, por_cat, pedido, tienda, dia):
    web = tienda[0] == 7
    pesos = np.array([CATEGORIAS[c][2] for c in CATEGORIAS], float)
    if web:
        pesos[0] *= 1.6                                   # la web vende más calzado
    pesos /= pesos.sum()
    for linea in range(1, 2 + int(azar.random() < .42) + int(azar.random() < .15)):
        cat = list(CATEGORIAS)[int(azar.choice(6, p=pesos))]
        p = por_cat[cat][int(azar.integers(20))]
        unidades = 1 + int(azar.random() < (.30 if cat == "Accesorios" else .06))
        precio, dto = p[3] * (1.04 if dia.year == 2026 else 1), descuento(web, dia)
        tablas["lineas"].append([pedido, linea, p[0], unidades, round(precio, 2), dto])
        clave = (dia.year, dia.month, tienda[0])
        tablas["mes"][clave] = tablas["mes"].get(clave, 0) + unidades * precio * (1 - dto) / 1.21
        if azar.random() < CATEGORIAS[cat][4 if web else 3]:
            vuelta = dia + timedelta(days=int(azar.integers(2, 26)))
            if vuelta <= FIN:
                tablas["devoluciones"].append([len(tablas["devoluciones"]) + 1, pedido, linea, vuelta, unidades])


def un_dia(azar, tablas, por_cat, dia):
    # cuántas compras repetidas tocan hoy: más de los clientes recientes que de los antiguos
    edad = (dia - INICIO).days - np.array(tablas["altas"])
    acumuladas = np.cumsum(.0035 * np.array(tablas["fuerza"]) * np.exp(-edad / 200))
    for t in TIENDAS:
        v = visitas_del_dia(azar, t, dia)
        if not v:
            continue
        tablas["visitas"].append([dia, t[0], v])
        tasa = t[6] / 100 * (1.05 if dia.year == 2026 else 1) * (1.25 if dia in BLACK else 1)
        for _ in range(azar.binomial(v, tasa)):
            pedido = len(tablas["pedidos"]) + 1
            cliente = cliente_de(azar, tablas, t, dia, acumuladas)
            hora = datetime(dia.year, dia.month, dia.day, int(azar.integers(10, 21)), int(azar.integers(60)))
            tablas["pedidos"].append([pedido, hora, t[0], cliente])
            anotar_lineas(azar, tablas, por_cat, pedido, t, dia)


def objetivos(mes):
    """El de cada mes es lo del año pasado más un 8 %. Para la tienda nueva, una estimación."""
    filas = []
    for (a, m, t) in sorted(mes):
        if a == 2026:
            antes = mes.get((2025, m, t))
            filas.append([date(a, m, 1), t, int(round((antes * 1.08 if antes else 46000 * MES[m - 1]) / 1000) * 1000)])
    return filas


def existencias(azar, prods):
    """Lo que hay en cada tienda el último día de cada mes."""
    filas = []
    for n in range(23):
        a, m = 2025 + n // 12, n % 12 + 1
        corte = date(a + m // 12, m % 12 + 1, 1) - timedelta(days=1)
        for t in TIENDAS:
            if corte >= t[4]:
                media = 40 if t[0] == 7 else 7
                filas += [[corte, t[0], p[0], int(azar.poisson(media * MES[m % 12]))] for p in prods]
    return filas


def main():
    azar = np.random.default_rng(SEMILLA)
    DATOS.mkdir(exist_ok=True)
    prods = productos(azar)
    por_cat = {c: [p for p in prods if p[2] == c] for c in CATEGORIAS}
    tablas = {k: [] for k in ("clientes", "altas", "fuerza", "pedidos", "lineas", "devoluciones", "visitas")} | {"mes": {}}
    for n in range((FIN - INICIO).days + 1):
        un_dia(azar, tablas, por_cat, INICIO + timedelta(days=n))
    # La caja solo guarda la categoría de hoy. El cambio queda anotado aparte.
    hoy = [[n, nombre, "Escalada" if n in MOVIDOS else c, p, k] for n, nombre, c, p, k in prods]
    cuentas = [[date(a, m, 1), t, round(v, 2)] for (a, m, t), v in sorted(tablas["mes"].items())]
    guardar("tiendas", ["tienda_id", "nombre", "ciudad", "zona", "apertura"], [t[:5] for t in TIENDAS])
    guardar("productos", ["producto_id", "nombre", "categoria", "precio", "coste"], hoy)
    guardar("cambios", ["producto_id", "fecha", "antes", "despues"],
            [[n, CAMBIO, "Accesorios", "Escalada"] for n in sorted(MOVIDOS)])
    guardar("clientes", ["cliente_id", "alta", "ciudad", "canal"], tablas["clientes"])
    guardar("pedidos", ["pedido_id", "momento", "tienda_id", "cliente_id"], tablas["pedidos"])
    guardar("lineas", ["pedido_id", "linea", "producto_id", "unidades", "precio", "descuento"], tablas["lineas"])
    guardar("devoluciones", ["devolucion_id", "pedido_id", "linea", "fecha", "unidades"], tablas["devoluciones"])
    guardar("visitas", ["fecha", "tienda_id", "visitas"], tablas["visitas"])
    guardar("objetivos", ["mes", "tienda_id", "objetivo"], objetivos(tablas["mes"]))
    guardar("contabilidad", ["mes", "tienda_id", "ventas"], cuentas)
    guardar("existencias", ["fecha", "tienda_id", "producto_id", "unidades"], existencias(azar, prods))


if __name__ == "__main__":
    main()
