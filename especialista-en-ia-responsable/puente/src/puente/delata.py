"""¿Se puede adivinar el sexo con las columnas que quedan?"""

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import GroupKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from puente.datos import RASGOS, SIN_HUECO, cargar


def adivina(tabla, columnas) -> float:
    m = make_pipeline(StandardScaler(), LogisticRegression())
    p = cross_val_predict(
        m,
        tabla[columnas].astype(float),
        tabla["sexo"] == "M",
        groups=tabla["persona"],
        cv=GroupKFold(5),
        method="predict_proba",
    )
    return float(roc_auc_score(tabla["sexo"] == "M", p[:, 1]))


if __name__ == "__main__":
    df = cargar()
    for nombre, cols in {
        "con los meses sin trabajar": RASGOS,
        "sin ellos": SIN_HUECO,
        "solo los meses": ["hueco"],
        "solo los turnos": ["turnos"],
    }.items():
        print(f"{nombre:28} {adivina(df, cols):.3f}")
    print(df.groupby("sexo")[["hueco", "turnos", "experiencia"]].mean())
