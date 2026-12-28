"""Tres notas para el mismo modelo. Solo una es verdad."""

import warnings

from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold, KFold, cross_val_score

from puente.datos import RASGOS, cargar

warnings.filterwarnings("ignore", message="The groups parameter")


def nota(modelo, X, df, corte, medida="roc_auc") -> float:
    return cross_val_score(
        modelo, X, df["llamada"], groups=df["persona"], cv=corte,
        scoring=medida,
    ).mean()  # fmt: skip


if __name__ == "__main__":
    df = cargar()
    X = df[RASGOS].astype(float)
    bosque = RandomForestClassifier(200, n_jobs=-1, random_state=0)
    mezcla = KFold(5, shuffle=True, random_state=0)
    gente = GroupKFold(5)
    con_nota = X.assign(nota=df["nota_entrevista"])
    print(
        f"con la nota de después  {nota(bosque, con_nota, df, gente):.3f}"
    )
    print(f"solicitudes mezcladas   {nota(bosque, X, df, mezcla):.3f}")
    print(f"por personas            {nota(bosque, X, df, gente):.3f}")
    nada = DummyClassifier(strategy="most_frequent")
    for nombre, m in {"siempre que no": nada, "el bosque": bosque}.items():
        print(f"{nombre}: acierta {nota(m, X, df, gente, 'accuracy'):.1%}")
