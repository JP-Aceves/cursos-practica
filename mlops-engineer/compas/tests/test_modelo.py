import numpy as np
import pandas as pd

from compas import modelo, puerta
from compas.datos import RASGOS


def test_aprende_de_un_punado(tablas):
    """Si no puede memorizar 200 filas, hay algo mal conectado."""
    t = tablas[0].groupby("baja").head(100)
    p = {"max_iter": 200, "min_samples_leaf": 2, "semilla": 0}
    assert modelo.medir(modelo.entrenar(t, p), t)["auc"] > 0.99


def test_gana_a_la_regla_tonta(entrenado, tablas):
    prueba = tablas[1]
    nota = entrenado.predict_proba(prueba[RASGOS])[:, 1]
    regla = -prueba.visitas_4s.to_numpy()
    assert modelo.acierto(prueba, nota, 130) > 1.3 * modelo.acierto(prueba, regla, 130)


def test_ningun_plan_se_queda_atras(entrenado, tablas):
    prueba = tablas[1]
    for plan, t in prueba.groupby("plan"):
        assert modelo.medir(entrenado, t)["auc"] > 0.62, plan


def test_un_impago_no_baja_la_nota(entrenado, tablas):
    x = tablas[1][RASGOS]
    peor = x.assign(pagos_fallidos=x.pagos_fallidos + 1)
    sube = entrenado.predict_proba(peor)[:, 1] - entrenado.predict_proba(x)[:, 1]
    assert (sube >= -0.01).mean() > 0.97


def test_contesta_a_una_fila_y_en_orden_cambiado(entrenado, tablas):
    x = tablas[1][RASGOS].head(50)
    entera = entrenado.predict_proba(x)[:, 1]
    una_a_una = [entrenado.predict_proba(x.iloc[[i]])[0, 1] for i in range(50)]
    assert np.allclose(entera, una_a_una)
    assert entera.min() >= 0 and entera.max() <= 1


def test_el_acierto_cuenta_por_semana():
    t = pd.DataFrame({"semana": [1, 1, 1, 2, 2, 2], "baja": [1, 0, 0, 0, 1, 1]})
    assert modelo.acierto(t, np.array([0.9, 0.1, 0.2, 0.9, 0.1, 0.2]), n=1) == 0.5


def test_la_puerta_no_ve_diferencia_donde_no_la_hay(entrenado, tablas):
    t = tablas[1]
    nota = entrenado.predict_proba(t[RASGOS])[:, 1]
    assert puerta.diferencia(t, nota, nota, veces=20) == (0, 0)


def test_la_puerta_ve_un_modelo_estropeado(entrenado, tablas):
    t = tablas[1]
    nota = entrenado.predict_proba(t[RASGOS])[:, 1]
    al_azar = np.random.default_rng(0).permutation(nota)
    _, alto = puerta.diferencia(t, al_azar, nota, veces=50)
    assert alto < -puerta.MARGEN
