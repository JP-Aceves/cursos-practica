"""Una carga larga sin confirmar y una lectura analítica a la vez, en READ COMMITTED."""
import psycopg

URL = "postgresql://datos:datos_prueba@localhost:47310/datos"

with psycopg.connect(URL) as carga, psycopg.connect(URL, autocommit=True) as lectura:
    carga.execute("DELETE FROM pedidos WHERE pedido_id % 2 = 0")
    dentro = carga.execute("SELECT count(*) FROM pedidos").fetchone()[0]
    fuera = lectura.execute("SELECT count(*) FROM pedidos").fetchone()[0]
    print(f"la carga ve {dentro} pedidos y la lectura ve {fuera}")
    carga.rollback()
    despues = lectura.execute("SELECT count(*) FROM pedidos").fetchone()[0]
    print(f"tras el rollback, la lectura ve {despues}")
