-- El mart de ventas, leído desde el bucket: DuckDB pone el cómputo y SeaweedFS solo los bytes.
SELECT date_trunc('month', fecha)::date AS mes, count(DISTINCT tienda_id) AS tiendas,
       sum(pedidos) AS pedidos, sum(importe_centimos) AS importe_centimos
FROM read_parquet('s3://trastienda-lago/lake/gold/mart_ventas_diarias/*/*/*.parquet', hive_partitioning = true)
WHERE anio = 2026 AND mes >= 8
GROUP BY ALL
ORDER BY mes;

-- Cuántos objetos hay por capa y tabla.
SELECT split_part(file, '/', 5) AS capa, split_part(file, '/', 6) AS carpeta, count(*) AS objetos
FROM glob('s3://trastienda-lago/lake/*/*/**')
GROUP BY ALL
ORDER BY 1, 2;
