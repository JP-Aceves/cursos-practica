"""De los ficheros crudos a dos tablas en las que se puede confiar."""
import pandas as pd


def limpiar_clientes(ruta="datos/clientes_crudo.csv"):
    d = pd.read_csv(ruta).drop_duplicates()
    iso = pd.to_datetime(d["alta"], format="%Y-%m-%d", errors="coerce")
    dmy = pd.to_datetime(d["alta"], format="%d/%m/%Y", errors="coerce")
    d["alta"] = iso.fillna(dmy)
    d["ciudad"] = d["ciudad"].str.strip().str.capitalize()
    d["canal"] = d["canal"].fillna("sin dato")
    assert d["cliente_id"].is_unique, "hay clientes repetidos"
    assert d["alta"].notna().all(), "hay fechas sin leer"
    return d


def limpiar_entregas(ruta="datos/entregas_crudo.csv"):
    e = pd.read_csv(ruta, parse_dates=["fecha"], dtype={"importe": "str"})
    e["importe"] = (e["importe"].str.replace(" €", "", regex=False)
                    .str.replace(",", ".", regex=False).astype(float))
    e["retraso"] = e["retraso"].mask(e["retraso"] == 999)  # 999 era «sin dato»
    e["ciudad"] = e["ciudad"].str.strip().str.capitalize()
    assert e["importe"].between(10, 300).all(), "importe fuera de rango"
    assert not e.duplicated(["cliente_id", "semana"]).any(), "entrega repetida"
    return e


if __name__ == "__main__":
    d, e = limpiar_clientes(), limpiar_entregas()
    d.to_parquet("datos/clientes.parquet", index=False)
    e.to_parquet("datos/entregas.parquet", index=False)
    print(len(d), "clientes ·", len(e), "entregas ·", e["retraso"].isna().sum(), "sin retraso")
