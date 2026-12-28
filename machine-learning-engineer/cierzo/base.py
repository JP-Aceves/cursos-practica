"""La base de cada problema: lo más sencillo que funciona. Lo que venga después tiene que ganarle."""
import json

import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from generar_envios import verdad

NUMEROS = ["km", "kilos", "hora", "lluvia_mm", "carga"]


def envios():
    """Entreno hasta agosto, validación en septiembre y octubre. Noviembre no se toca hasta el módulo 05."""
    t = pd.read_csv("datos/envios.csv", parse_dates=["fecha"])
    mes = t.fecha.dt.month
    return t[mes <= 8], t[mes.isin([9, 10])], t[mes == 11]


def mensajes(parte):
    return [json.loads(x) for x in open(f"datos/mensajes_{parte}.jsonl")]


def recta():
    return make_pipeline(make_column_transformer((StandardScaler(), NUMEROS), (OneHotEncoder(), ["centro"])),
                         LogisticRegression(max_iter=1000))


def arboles():
    return make_pipeline(make_column_transformer(("passthrough", NUMEROS), (OneHotEncoder(sparse_output=False), ["centro"])),
                         HistGradientBoostingClassifier(learning_rate=0.06, max_iter=150, max_leaf_nodes=15, random_state=0))


def palabras():
    return make_pipeline(TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True), LogisticRegression(max_iter=1000, alpha=0.1))


def main():
    entreno, val, _ = envios()
    notas = {n: m.fit(entreno, entreno.tarde).predict_proba(val)[:, 1] for n, m in [("recta", recta()), ("árboles", arboles())]}
    for nombre, p in (notas | {"techo": verdad(val)}).items():
        print(f"envíos · {nombre:8} AUC {roc_auc_score(val.tarde, p):.3f} · AP {average_precision_score(val.tarde, p):.3f}")
    a = mensajes("entreno")
    m = palabras().fit([x["texto"] for x in a], [x["tipo"] for x in a])
    for parte in ("facil", "prueba"):
        b = mensajes(parte)
        print(f"mensajes · {parte:7} acierto {m.score([x['texto'] for x in b], [x['tipo'] for x in b]):.1%}")


if __name__ == "__main__":
    main()
