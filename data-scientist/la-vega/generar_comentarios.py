"""Comentarios inventados de clientes de La Vega, con su tema puesto a mano."""
import numpy as np
import pandas as pd

FRASES = {
    "entrega": ["llegó dos horas tarde", "nadie avisó del retraso", "el repartidor no llamó",
                "la dejaron en el portal", "vino otro día", "cambiaron la hora sin avisar"],
    "producto": ["los tomates venían golpeados", "la lechuga estaba mustia", "faltaban las patatas",
                 "la fruta sin madurar", "había moho en las fresas", "vino menos verdura"],
    "precio": ["ha subido demasiado", "sale más cara que el mercado", "me cobraron dos veces",
               "no entiendo la factura", "el descuento no se aplicó", "pago más por lo mismo"],
}
SALUDOS = ["Hola,", "Buenas,", "Otra vez:", "Esta semana", "La verdad,", ""]
RELLENO = ["la caja está bien pero", "llevo meses con vosotros y", "en general contento, aunque",
           "mi pareja dice que", "no suelo quejarme,", ""]
CIERRES = ["Espero respuesta.", "Gracias.", "Lo pensaré.", "Así no sigo.", "Un saludo.", ""]


def comentarios(n=900, semilla=21):
    azar = np.random.default_rng(semilla)
    filas = []
    for i in range(1, n + 1):
        tema = azar.choice(list(FRASES), p=[.45, .35, .20])
        frase = azar.choice(FRASES[tema])
        if azar.random() < .25:  # una de cada cuatro habla también de otra cosa
            otro = azar.choice([t for t in FRASES if t != tema])
            frase += " y " + azar.choice(FRASES[otro])
        partes = [azar.choice(SALUDOS), azar.choice(RELLENO), frase + ".", azar.choice(CIERRES)]
        filas.append((i, " ".join(p for p in partes if p), tema))
    return pd.DataFrame(filas, columns=["comentario_id", "texto", "tema"])


if __name__ == "__main__":
    comentarios().to_csv("datos/comentarios.csv", index=False)
