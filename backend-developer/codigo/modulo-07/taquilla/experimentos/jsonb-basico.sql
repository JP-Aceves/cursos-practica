-- JSONB en la tabla de eventos: contiene, extrae texto y el null de JSON.
SELECT id, nombre FROM eventos WHERE detalles @> '{"accesible": true}' AND id <= 10 ORDER BY id;

SELECT id, detalles ->> 'edadMinima' AS edad FROM eventos WHERE id IN (4, 9);

SELECT '{"edadMinima": null}'::jsonb ->> 'edadMinima' IS NULL AS clave_con_null,
       '{}'::jsonb ->> 'edadMinima' IS NULL AS sin_la_clave,
       'null'::jsonb IS NULL AS json_null_es_sql_null;

SELECT '{"idiomas": ["es", "en"]}'::jsonb @> '{"idiomas": ["en"]}' AS contiene_en,
       '{"idiomas": ["es", "en"]}'::jsonb @> '{"idiomas": "en"}' AS texto_no_es_lista;
