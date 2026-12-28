"""Mensajes convertidos en vectores: clasificar por parecido y encontrar incidencias iguales."""
import time

import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.linear_model import LogisticRegression

from base import mensajes

MODELO = "intfloat/multilingual-e5-small"
RESUELTAS = [
    ("Reexpedir desde Madrid: el paquete se quedó en la jaula 4.", "donde_esta"),
    ("Abrir parte de daños y pedir foto del embalaje.", "danado"),
    ("Corregir la calle antes de las 20:00; sale en el reparto siguiente.", "direccion"),
    ("Mandar una furgoneta a casa del cliente para llevarse la devolución.", "recogida"),
    ("Anular el cargo duplicado y enviar la factura con el NIF bueno.", "factura"),
    ("Pedir al repartidor la firma y la posición de la entrega: el cliente dice que no la tiene.", "no_recibido"),
]


def vectores(modelo, textos, papel="query"):
    """Este modelo quiere saber si el texto pregunta o responde."""
    return modelo.encode([f"{papel}: {t}" for t in textos], normalize_embeddings=True, batch_size=64)


def main():
    modelo = SentenceTransformer(MODELO, device="cpu")
    a, b = mensajes("entreno"), mensajes("prueba")
    inicio = time.time()
    A, B = vectores(modelo, [x["texto"] for x in a]), vectores(modelo, [x["texto"] for x in b])
    print(f"{A.shape} en {time.time() - inicio:.0f} s")
    ya, yb = np.array([x["tipo"] for x in a]), np.array([x["tipo"] for x in b])
    print(f"vectores + regresión logística: {LogisticRegression(max_iter=2000, alpha=0.1).fit(A, ya).score(B, yb):.1%}")
    cerca = np.argsort(-B @ A.T, axis=1)[:, :5]
    votos = [max(set(v), key=list(v).count) for v in ya[cerca]]
    print(f"los cinco más parecidos votan : {np.mean(votos == yb):.1%}")
    D = vectores(modelo, [r[0] for r in RESUELTAS], "passage")
    tipos = np.array([r[1] for r in RESUELTAS])
    orden = np.argsort(-B @ D.T, axis=1)
    print(f"su solución sale la primera: {np.mean(tipos[orden[:, 0]] == yb):.1%} · entre las dos primeras: "
          f"{np.mean([(t[:2] == y).any() for t, y in zip(tipos[orden], yb)]):.1%}")
    k = int(np.argmin(B[0] @ D.T))
    print("mensaje:", b[0]["texto"], "\nprimera:", RESUELTAS[orden[0, 0]][0], f"({(B[0] @ D.T).max():.2f})",
          "\núltima :", RESUELTAS[k][0], f"({(B[0] @ D.T).min():.2f})")


if __name__ == "__main__":
    main()
