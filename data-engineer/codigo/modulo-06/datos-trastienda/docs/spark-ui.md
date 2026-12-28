# Lo leído en la Spark UI

Apuntes del repositorio sobre cómo se lee la interfaz de Spark 4.2.1. Datos de una ejecución de
`spark/trabajos/sal.py` con la carga media del Mac entre 8 y 11; cambian en cada ejecución.

## Vocabulario: dónde se ve cada cosa

| Término | Dónde se ve en la interfaz |
|---|---|
| Job | Pestaña Jobs: lista con descripción y duración; el detalle trae el DAG |
| Stage | Pestaña Stages, y la columna «Stages: Succeeded/Total» de Jobs |
| Task | Detalle de un stage: tabla de tasks y resumen |
| Executor | Pestaña Executors. Con `local[2]` solo aparece `driver` |
| Shuffle | «Shuffle Read» y «Shuffle Write» en Stages; nodos `Exchange` en SQL / DataFrame |
| Caché | Pestaña Storage, tras la primera acción |

Un `count()` y un `write` son jobs distintos porque cada acción lanza los suyos. Con AQE encendida,
un mismo `count()` puede salir como dos jobs (clase 01).

## Un stage con sesgo (stage 2 de `sal.py`, `repartition("tienda_id")`)

«Summary Metrics for 200 Completed Tasks»:

| Métrica | Mínimo | Mediana | Máximo |
|---|---|---|---|
| Duración | 2,0 ms | 4,0 ms | 4 s |
| Shuffle Read (tamaño / filas) | 0,0 B / 0 | 0,0 B / 0 | 68,7 MiB / 2.084.002 |
| Spill (memoria) | 0,0 B | 0,0 B | 176 MiB |
| Spill (disco) | 0,0 B | 0,0 B | 46 MiB |

190 de las 200 tasks no tienen filas. La task de la web (tienda 9, el 70,2 % de las líneas) lee
2.084.002 filas, dura 4 s y vuelca 46 MiB a disco. Con sal de 4, la mayor lee 529.408 filas y dura 1,4 s.

## Cómo se abre una aplicación terminada

```
curl -s "http://localhost:47331/api/v1/applications?status=completed&limit=3"
curl -s "http://localhost:47331/api/v1/applications/<id>/stages/2/0/taskSummary?quantiles=0.5,1.0"
```

Página de cada aplicación: `http://localhost:47331/history/<id>/jobs/`.
