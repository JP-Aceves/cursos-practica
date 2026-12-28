"""Regresión logística a mano, con NumPy: la pérdida, su derivada y cuesta abajo."""
import numpy as np
from sklearn.metrics import roc_auc_score

from base import NUMEROS, envios


def preparar(entreno, val):
    """La media y la desviación salen solo del entreno."""
    m, s = entreno[NUMEROS].mean(), entreno[NUMEROS].std()
    return [((t[NUMEROS] - m) / s).to_numpy() for t in (entreno, val)]


def predecir(X, w, b):
    return 1 / (1 + np.exp(-(X @ w + b)))


def perdida(y, p):
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))


def derivadas(X, y, p):
    """Cuánto cambia la pérdida si muevo un poco cada peso."""
    error = p - y
    return X.T @ error / len(y), error.mean()


def comprobar(X, y, w, b, paso=1e-5):
    """Mueve un peso a mano y mira si la pérdida cambia lo que dice la fórmula."""
    dw, _ = derivadas(X, y, predecir(X, w, b))
    mas, menos = w.copy(), w.copy()
    mas[0] += paso
    menos[0] -= paso
    a_mano = (perdida(y, predecir(X, mas, b)) - perdida(y, predecir(X, menos, b))) / (2 * paso)
    return dw[0], a_mano


def entrenar(X, y, ritmo, pasos=200):
    w, b, historia = np.zeros(X.shape[1]), 0.0, []
    for _ in range(pasos):
        p = predecir(X, w, b)
        historia.append(perdida(y, p))
        dw, db = derivadas(X, y, p)
        w, b = w - ritmo * dw, b - ritmo * db
    return w, b, historia


def main():
    entreno, val, _ = envios()
    X, V = preparar(entreno, val)
    y = entreno.tarde.to_numpy()
    print("fórmula y a mano:", *[f"{d:.6f}" for d in comprobar(X, y, np.zeros(5), 0.0)])
    for ritmo in (0.01, 0.5, 20):
        w, b, h = entrenar(X, y, ritmo)
        print(f"ritmo {ritmo:5}: {h[0]:.3f} -> {h[10]:.3f} -> {h[-1]:.3f}  AUC {roc_auc_score(val.tarde, predecir(V, w, b)):.3f}")
    w, b, _ = entrenar(X, y, 0.5)
    print({n: round(float(x), 2) for n, x in zip(NUMEROS, w)}, "b", round(float(b), 2))


if __name__ == "__main__":
    main()
