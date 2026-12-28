{# Una vista por tabla del lago: dbt no ingiere, así que el almacén ve el Parquet tal como llegó. #}
{% macro registrar_lago() %}
    {% set tablas = {
        'ficheros_pedidos': 'ficheros/pedidos',
        'ficheros_lineas_pedido': 'ficheros/lineas_pedido',
        'operativa_clientes': 'operativa/clientes',
        'operativa_productos': 'operativa/productos',
    } %}
    create schema if not exists raw;
    {% for vista, carpeta in tablas.items() %}
    create or replace view raw.{{ vista }} as
        select * from read_parquet('{{ var("lago", "../lake/raw") }}/{{ carpeta }}/*/*.parquet',
                                   hive_partitioning = true, union_by_name = true);
    {% endfor %}
{% endmacro %}
