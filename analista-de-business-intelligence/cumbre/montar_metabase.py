"""Monta Metabase desde cero: cuenta, base de datos, claves, cuadro con filtro, métrica y permisos."""
import json
import time
import urllib.error
import urllib.request

URL = "http://localhost:3000"
CORREO = "analista@cumbre.example"
CLAVE = "Cumbre-2026-local"
SESION = {}


def pedir(metodo, ruta, cuerpo=None):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    cabeceras = {"Content-Type": "application/json", **SESION}
    peticion = urllib.request.Request(URL + ruta, datos, cabeceras, method=metodo)
    try:
        with urllib.request.urlopen(peticion, timeout=60) as r:
            texto = r.read()
            return json.loads(texto) if texto else None
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{metodo} {ruta}: {e.code} {e.read().decode()[:400]}")


def entrar():
    props = pedir("GET", "/api/session/properties")
    if props.get("setup-token") and not props.get("has-user-setup"):
        r = pedir("POST", "/api/setup", {
            "token": props["setup-token"],
            "user": {"first_name": "Ana", "last_name": "Lista", "email": CORREO, "password": CLAVE},
            "prefs": {"site_name": "Cumbre", "site_locale": "es", "allow_tracking": False}})
    else:
        r = pedir("POST", "/api/session", {"username": CORREO, "password": CLAVE})
    SESION["X-Metabase-Session"] = r["id"]


def base():
    for b in pedir("GET", "/api/database")["data"]:
        if b["name"] == "Cumbre":
            return b["id"]
    b = pedir("POST", "/api/database", {"name": "Cumbre", "engine": "postgres", "details": {
        "host": "db", "port": 5432, "dbname": "cumbre", "user": "cumbre", "password": "cumbre",
        "schema-filters-type": "inclusion", "schema-filters-patterns": "bi"}})
    return b["id"]


def tarjeta(nombre, sql, bd, coleccion, forma="table", ajustes=None, filtros=None, tipo="question"):
    return pedir("POST", "/api/card", {
        "name": nombre, "type": tipo, "display": forma, "collection_id": coleccion,
        "visualization_settings": ajustes or {},
        "dataset_query": {"database": bd, "type": "native",
                          "native": {"query": sql, "template-tags": filtros or {}}}})["id"]


CANAL = {"canal": {"id": "c0", "name": "canal", "display-name": "Canal", "type": "text"}}
FILTRO = " [[and t.canal = {{canal}}]]"
UNION = "from bi.hechos_ventas v join bi.dim_fecha f using (fecha) join bi.dim_tienda t using (tienda_id)"


def campo(tablas, tabla, columna):
    return next(c["id"] for c in tablas[tabla]["fields"] if c["name"] == columna)


def claves(bd):
    """Le dice a Metabase por dónde se unen las ventas con cada dimensión."""
    for _ in range(60):
        tablas = {t["name"]: t for t in pedir("GET", f"/api/database/{bd}/metadata")["tables"]}
        if "dim_tienda" in tablas and tablas["dim_tienda"]["fields"]:
            break
        time.sleep(2)
    for dimension, columna in (("dim_tienda", "tienda_id"), ("dim_producto", "producto_clave"), ("dim_fecha", "fecha")):
        destino = campo(tablas, dimension, columna)
        pedir("PUT", f"/api/field/{destino}", {"semantic_type": "type/PK"})
        for hechos in ("hechos_ventas", "hechos_devoluciones"):
            pedir("PUT", f"/api/field/{campo(tablas, hechos, columna)}",
                  {"semantic_type": "type/FK", "fk_target_field_id": destino})
    return tablas


def metrica(bd, tablas, col):
    """Una métrica del catálogo y una pregunta que la usa, sin escribir SQL."""
    ventas = tablas["hechos_ventas"]["id"]
    suma = ["sum", ["field", campo(tablas, "hechos_ventas", "importe"), None]]
    canal = ["field", campo(tablas, "dim_tienda", "canal"),
             {"source-field": campo(tablas, "hechos_ventas", "tienda_id")}]
    fecha = ["field", campo(tablas, "hechos_ventas", "fecha"), None]
    base_ = {"collection_id": col, "visualization_settings": {}}
    m = pedir("POST", "/api/card", {
        **base_, "name": "Ventas brutas", "type": "metric", "display": "scalar",
        "description": "Importe cobrado sin IVA, con el descuento restado y antes de devoluciones.",
        "dataset_query": {"database": bd, "type": "query",
                          "query": {"source-table": ventas, "aggregation": [suma]}}})["id"]
    p = pedir("POST", "/api/card", {
        **base_, "name": "Ventas de noviembre por canal", "display": "bar",
        "dataset_query": {"database": bd, "type": "query", "query": {
            "source-table": ventas, "aggregation": [["metric", m]], "breakout": [canal],
            "filter": ["between", fecha, "2026-11-01", "2026-11-30"]}}})["id"]
    return m, p


def cifras(bd, col):
    euros = {"number_style": "decimal", "decimals": 0, "number_separators": ",.", "suffix": " €"}
    una = {
        "Ventas de noviembre": f"select sum(importe) as ventas {UNION} where f.mes = '2026-11-01'{FILTRO}",
        "Hace un año": f"select sum(importe) as ventas {UNION} where f.mes = '2025-11-01'{FILTRO}",
        "Tiendas de siempre": f"select round(100 * (sum(importe) filter (where f.anio = 2026) / sum(importe) filter (where f.anio = 2025) - 1), 1) as cambio {UNION} where f.mes_num = 11 and t.comparable and t.canal = 'Tienda'",
    }
    ids = []
    for n, (nombre, sql) in enumerate(una.items()):
        columna = "cambio" if n == 2 else "ventas"
        ajuste = {"suffix": " %", "prefix": "+", "number_separators": ",."} if n == 2 else euros
        ids.append(tarjeta(nombre, sql, bd, col, "scalar",
                           {"column_settings": {json.dumps(["name", columna]): ajuste}}, None if n == 2 else CANAL))
    return ids


def graficos(bd, col):
    ids = []
    ids.append(tarjeta(
        "Ventas por mes, este año y el anterior",
        f"select f.mes_num as mes, sum(importe) filter (where f.anio = 2025) as \"2025\", "
        f"sum(importe) filter (where f.anio = 2026) as \"2026\" {UNION} where f.mes_num < 12{FILTRO} group by 1 order by 1",
        bd, col, "line", {"graph.dimensions": ["mes"], "graph.metrics": ["2025", "2026"],
                          "graph.x_axis.scale": "ordinal", "graph.y_axis.title_text": "Euros sin IVA",
                          "series_settings": {"2025": {"color": "#9AA0A6"}, "2026": {"color": "#227A4A"}}}, CANAL))
    ids.append(tarjeta(
        "Cumplimiento del objetivo de noviembre",
        "select t.nombre as tienda, round(100 * v.importe / o.objetivo) as cumple from bi.hechos_objetivos o "
        "join bi.dim_tienda t using (tienda_id) join (select tienda_id, sum(importe) as importe "
        "from bi.hechos_ventas where fecha >= '2026-11-01' group by 1) v using (tienda_id) "
        f"where o.mes = '2026-11-01'{FILTRO} order by 2 desc",
        bd, col, "row", {"graph.dimensions": ["tienda"], "graph.metrics": ["cumple"],
                         "graph.show_goal": True, "graph.goal_value": 100, "graph.goal_label": "Objetivo",
                         "series_settings": {"cumple": {"color": "#227A4A"}}}, CANAL))
    ids.append(tarjeta(
        "Devuelto por categoría en octubre, en % de lo vendido",
        "select p.categoria, round(100.0 * sum(d.importe) / max(v.importe), 1) as devuelto "
        "from bi.hechos_devoluciones d join bi.dim_producto p using (producto_clave) join bi.dim_tienda t using (tienda_id) "
        "join (select p.categoria, sum(importe) as importe from bi.hechos_ventas join bi.dim_producto p using (producto_clave) "
        f"join bi.dim_tienda t using (tienda_id) where fecha between '2026-10-01' and '2026-10-31'{FILTRO} group by 1) v using (categoria) "
        f"where d.fecha between '2026-10-01' and '2026-10-31'{FILTRO} group by 1 order by 2 desc",
        bd, col, "row", {"graph.dimensions": ["categoria"], "graph.metrics": ["devuelto"],
                         "series_settings": {"devuelto": {"color": "#227A4A"}}}, CANAL))
    return ids


def cuadro(bd):
    col = pedir("POST", "/api/collection", {"name": "Dirección comercial"})["id"]
    ids = cifras(bd, col) + graficos(bd, col)
    sitios = [(0, 0, 8, 3), (0, 8, 8, 3), (0, 16, 8, 3), (3, 0, 24, 7), (10, 0, 12, 7), (10, 12, 12, 7)]
    tablero = pedir("POST", "/api/dashboard", {
        "name": "Ventas de Cumbre", "collection_id": col,
        "description": "Ventas brutas sin IVA, con el descuento restado. Datos hasta el 30 de noviembre de 2026.",
        "parameters": [{"id": "canal", "name": "Canal", "slug": "canal", "type": "string/=", "sectionId": "string",
                        "values_source_type": "static-list", "values_source_config": {"values": ["Tienda", "Web"]}}]})["id"]
    pedir("PUT", f"/api/dashboard/{tablero}", {"dashcards": [
        {"id": -n - 1, "card_id": i, "row": f, "col": c, "size_x": x, "size_y": y, "visualization_settings": {},
         "parameter_mappings": [] if n == 2 else [
             {"parameter_id": "canal", "card_id": i, "target": ["variable", ["template-tag", "canal"]]}]}
        for n, (i, (f, c, x, y)) in enumerate(zip(ids, sitios))]})
    return col, tablero


def permisos(col):
    grupo = pedir("POST", "/api/permissions/group", {"name": "Dirección"})["id"]
    grafo = pedir("GET", "/api/collection/graph")
    todos = next(g["id"] for g in pedir("GET", "/api/permissions/group") if g["name"] == "All Users")
    grafo["groups"][str(grupo)] = {str(col): "read"}
    grafo["groups"][str(todos)][str(col)] = "none"
    pedir("PUT", "/api/collection/graph", grafo)
    return grupo


if __name__ == "__main__":
    for _ in range(60):
        try:
            if pedir("GET", "/api/health")["status"] == "ok":
                break
        except (OSError, SystemExit):
            time.sleep(2)
    entrar()
    bd = base()
    tablas = claves(bd)
    col, tablero = cuadro(bd)
    metrica(bd, tablas, col)
    permisos(col)
    print(f"{URL}/dashboard/{tablero}   {CORREO} / {CLAVE}")
