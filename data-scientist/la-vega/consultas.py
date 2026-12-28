"""Las preguntas de la clase, en SQL sobre los Parquet."""
import duckdb

con = duckdb.connect()
con.execute("CREATE VIEW clientes AS FROM 'datos/clientes.parquet'")
con.execute("CREATE VIEW entregas AS FROM 'datos/entregas.parquet'")

BAJA_POR_CANAL = """
SELECT canal, count(*) AS clientes, round(100 * avg(baja), 1) AS baja_pct
FROM clientes GROUP BY canal ORDER BY baja_pct DESC
"""

MAL = """
SELECT count(*) AS filas, round(100 * avg(c.baja), 1) AS baja_pct
FROM clientes c JOIN entregas e USING (cliente_id)
"""

BIEN = """
WITH por_cliente AS (
    SELECT cliente_id, avg(retraso) AS retraso_medio, sum(importe) AS gasto
    FROM entregas WHERE semana <= 4 GROUP BY cliente_id
)
SELECT count(*) AS filas, round(100 * avg(c.baja), 1) AS baja_pct,
       round(avg(p.gasto), 2) AS gasto_4_semanas
FROM clientes c JOIN por_cliente p USING (cliente_id)
"""

COHORTES = """
SELECT strftime(c.alta, '%Y-%m') AS mes, count(DISTINCT c.cliente_id) AS altas,
       round(100 * count(*) FILTER (e.semana = 8)  / count(DISTINCT c.cliente_id), 1) AS sem_8,
       round(100 * count(*) FILTER (e.semana = 12) / count(DISTINCT c.cliente_id), 1) AS sem_12
FROM clientes c JOIN entregas e USING (cliente_id)
GROUP BY mes ORDER BY mes
"""

PRIMER_RETRASO = """
SELECT cliente_id, semana, retraso,
       avg(retraso) OVER (PARTITION BY cliente_id ORDER BY semana
                          ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS media_3
FROM entregas QUALIFY row_number() OVER (PARTITION BY cliente_id ORDER BY semana) <= 4
ORDER BY cliente_id, semana LIMIT 4
"""

if __name__ == "__main__":
    for nombre in ["BAJA_POR_CANAL", "MAL", "BIEN", "COHORTES", "PRIMER_RETRASO"]:
        print(f"\n{nombre}")
        print(con.sql(globals()[nombre]))
