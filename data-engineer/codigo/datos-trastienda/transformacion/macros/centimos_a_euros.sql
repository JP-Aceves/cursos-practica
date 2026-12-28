{% macro centimos_a_euros(columna, decimales=2) %}
    round({{ columna }} / 100.0, {{ decimales }})
{% endmacro %}
