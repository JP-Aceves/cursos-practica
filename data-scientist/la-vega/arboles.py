"""Un árbol, un bosque y boosting contra la logística."""
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.tree import DecisionTreeClassifier, export_text

from logistica import modelo, notas, preparar
from tabla import GRUPOS, NUMEROS, separar, tabla

X = NUMEROS + GRUPOS


def arbol(**opciones):
    return make_pipeline(preparar(), DecisionTreeClassifier(**opciones))


def candidatos():
    return {
        "logística": modelo(),
        "un árbol sin límite": arbol(random_state=0),
        "un árbol de 3 niveles": arbol(max_depth=3, random_state=0),
        "bosque": make_pipeline(preparar(), RandomForestClassifier(
            400, min_samples_leaf=20, random_state=0, n_jobs=-1)),
        "boosting": make_pipeline(preparar(), HistGradientBoostingClassifier(
            learning_rate=.05, max_iter=100, max_leaf_nodes=8, random_state=0)),
    }


def profundidad(antes, despues, niveles=range(1, 16)):
    filas = []
    for n in niveles:
        m = arbol(max_depth=n, random_state=0).fit(antes[X], antes["baja"])
        filas.append((n, *[roc_auc_score(t["baja"], m.predict_proba(t[X])[:, 1])
                           for t in (antes, despues)]))
    return pd.DataFrame(filas, columns=["niveles", "vistos", "nuevos"])


if __name__ == "__main__":
    antes, despues = separar(tabla())
    dos = ["incidencias", "pausas"]
    chico = DecisionTreeClassifier(max_depth=2, random_state=0).fit(antes[dos], antes["baja"])
    print(export_text(chico, feature_names=dos, show_weights=True))
    filas = {}
    for nombre, m in candidatos().items():
        m.fit(antes[X], antes["baja"])
        vistos = roc_auc_score(antes["baja"], m.predict_proba(antes[X])[:, 1])
        filas[nombre] = {"auc_vistos": vistos, **notas(despues["baja"], m.predict_proba(despues[X])[:, 1])}
    print(pd.DataFrame(filas).T.round(3).to_string())
    print(profundidad(antes, despues).round(3).to_string(index=False))
