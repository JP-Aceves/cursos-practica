-- El email es un dato personal: en gold no entra. Si hay que unir por persona, se entrega un seudónimo, no el email.
-- Sin sal, el mismo email da siempre el mismo hash y quien conozca un email puede comprobarlo; la sal vive fuera del código.
SELECT cliente_id,
       regexp_replace(email, '^[^@]+', '***')                    AS email_enmascarado,
       left(sha256(email), 12)                                   AS seudonimo_sin_sal,
       left(sha256(email || '${SAL_EMAIL}'), 12)            AS seudonimo_con_sal
FROM read_parquet('s3://trastienda-lago/lake/raw/operativa/clientes/*/*.parquet', hive_partitioning = true, union_by_name = true)
QUALIFY row_number() OVER (PARTITION BY cliente_id ORDER BY fecha DESC) = 1
ORDER BY cliente_id::bigint
LIMIT 3;

-- La misma comprobación sobre un email que alguien ya conocía.
SELECT left(sha256('alba.suarez3@example.test'), 12) AS lo_que_calcula_quien_conoce_el_email;
