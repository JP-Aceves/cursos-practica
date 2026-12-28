"""Clasificar comentarios: contar palabras, comparar significados y medir."""
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

PALABRAS = {"entrega": ["tarde", "retraso", "repartidor", "portal", "hora"],
            "producto": ["tomate", "lechuga", "patata", "fruta", "verdura", "moho"],
            "precio": ["cara", "cobraron", "factura", "descuento", "pago", "subido"]}


def reglas(texto):
    """La base: el tema con más palabras de su lista."""
    t = texto.lower()
    return max(PALABRAS, key=lambda tema: sum(p in t for p in PALABRAS[tema]))


def clasificador():
    return make_pipeline(TfidfVectorizer(ngram_range=(1, 2), min_df=2, strip_accents="unicode"),
                         LogisticRegression(max_iter=1000))


def curva(X, y, Xt, yt, tamaños=(15, 30, 60, 120, 300, 675)):
    return {n: f1_score(yt, clasificador().fit(X[:n], y[:n]).predict(Xt), average="macro")
            for n in tamaños}


def frases_nuevas(d):
    """Entrena sin ver nunca seis de las dieciocho frases y examina solo con ellas."""
    ocultas = ["nadie avisó del retraso", "la dejaron en el portal", "había moho en las fresas",
               "vino menos verdura", "me cobraron dos veces", "ha subido demasiado"]
    hay = d["texto"].str.contains("|".join(ocultas))
    p = clasificador().fit(d["texto"][~hay], d["tema"][~hay]).predict(d["texto"][hay])
    base = f1_score(d["tema"][hay], d["texto"][hay].map(reglas), average="macro")
    return f1_score(d["tema"][hay], p, average="macro"), base, hay.sum()


if __name__ == "__main__":
    d = pd.read_csv("datos/comentarios.csv")
    print(d["tema"].value_counts().to_string())
    X, Xt, y, yt = train_test_split(d["texto"], d["tema"], test_size=.25,
                                    stratify=d["tema"], random_state=0)
    print("reglas:", round(f1_score(yt, Xt.map(reglas), average="macro"), 3))
    m = clasificador().fit(X, y)
    p = pd.Series(m.predict(Xt), Xt.index)
    print(classification_report(yt, p, digits=2))
    print(confusion_matrix(yt, p, labels=m.classes_), m.classes_)
    print({n: round(v, 2) for n, v in curva(X, y, Xt, yt).items()})
    seguro = pd.Series(m.predict_proba(Xt).max(axis=1), Xt.index)
    for corte in (0, .6, .8):
        s = seguro >= corte
        print("seguro al %.0f %%: contesta %.0f %% y acierta %.0f %%"
              % (corte * 100, s.mean() * 100, (p[s] == yt[s]).mean() * 100))
    print("con frases que nunca vio: %.2f (reglas: %.2f) en %d comentarios" % frases_nuevas(d))
    for t in Xt[p != yt].head(5):
        print("-", t, "| era", yt[Xt == t].iloc[0], "| dijo", p[Xt == t].iloc[0])
    for frase in ["El chico de la furgoneta apareció cuando ya estábamos cenando", "Me parece un robo"]:
        print(frase, "->", m.predict([frase])[0], m.predict_proba([frase]).max().round(2))
