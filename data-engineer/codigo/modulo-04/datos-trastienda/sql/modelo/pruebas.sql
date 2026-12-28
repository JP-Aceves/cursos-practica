-- Cada prueba es una consulta que debe devolver cero filas.

-- prueba: grano, una fila por línea de pedido
SELECT pedido_id, linea FROM fct_lineas_pedido GROUP BY pedido_id, linea HAVING count(*) > 1;

-- prueba: ninguna fila del hecho apunta a una dimensión que no existe
SELECT f.pedido_id, f.linea
FROM fct_lineas_pedido AS f
LEFT JOIN dim_fecha    AS d1 USING (fecha_sk)
LEFT JOIN dim_cliente  AS d2 USING (cliente_sk)
LEFT JOIN dim_tienda   AS d3 USING (tienda_sk)
LEFT JOIN dim_producto AS d4 USING (producto_sk)
WHERE d1.fecha_sk IS NULL OR d2.cliente_sk IS NULL OR d3.tienda_sk IS NULL OR d4.producto_sk IS NULL;

-- prueba: el hecho tiene las mismas líneas y el mismo importe que el origen
SELECT *
FROM (SELECT count(*) AS lineas, sum(importe_centimos) AS importe FROM fct_lineas_pedido) AS h,
     (SELECT count(*) AS lineas,
             sum(cantidad * precio_unitario_centimos - descuento_centimos) AS importe
      FROM o_lineas_pedido) AS o
WHERE h.lineas <> o.lineas OR h.importe <> o.importe;

-- prueba: una sola versión actual por cliente
SELECT cliente_id FROM dim_cliente WHERE es_actual GROUP BY cliente_id HAVING count(*) <> 1;

-- prueba: ninguna versión vacía
SELECT cliente_sk FROM dim_cliente WHERE valido_hasta <= valido_desde;

-- prueba: sin huecos ni solapes entre versiones de un cliente
SELECT cliente_id, valido_desde, valido_hasta, siguiente_desde
FROM (SELECT cliente_id, valido_desde, valido_hasta,
             lead(valido_desde) OVER (PARTITION BY cliente_id ORDER BY valido_desde) AS siguiente_desde
      FROM dim_cliente)
WHERE siguiente_desde IS NOT NULL AND siguiente_desde <> valido_hasta;
