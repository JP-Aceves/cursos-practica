"""La misma decisión, con una regla escrita y con una regla aprendida."""

from sklearn.tree import DecisionTreeClassifier, export_text

from puente.datos import RASGOS, cargar


def a_mano(s) -> bool:
    """La escribió una persona en 2019. Nadie recuerda por qué el 45."""
    return (
        bool(s["certificado"] or s["experiencia"] >= 3) and s["viaje"] <= 45
    )


if __name__ == "__main__":
    df = cargar()
    arbol = DecisionTreeClassifier(max_depth=2, random_state=0)
    arbol.fit(df[RASGOS].astype(float), df["llamada"])
    print(export_text(arbol, feature_names=RASGOS, decimals=1))
    regla = df.apply(a_mano, axis=1)
    print(f"la regla a mano acierta {(regla == df['llamada']).mean():.1%}")
    hace = arbol.predict(df[RASGOS].astype(float))
    print(f"el árbol acierta        {(hace == df['llamada']).mean():.1%}")
