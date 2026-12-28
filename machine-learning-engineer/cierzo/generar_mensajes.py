"""Mensajes de clientes a Cierzo. Las frases de prueba están escritas de otra manera que las de entreno."""
import json
import random
from pathlib import Path

DATOS = Path("datos")
SALUDOS = ["Hola, ", "Buenas tardes. ", "Buenos días, ", "", "", "", "Oye, ", "Perdonad, "]
FINALES = [" Gracias.", " Un saludo.", "", "", "", " Espero respuesta.", " Es urgente.", " Llevo así desde el {dia}."]
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
COSAS = ["una lámpara", "un libro", "unas botas", "un monitor", "una vajilla", "un regalo", "una silla", "un teclado"]

ENTRENO = {
    "donde_esta": ["¿Dónde está mi paquete {e}?", "El envío {e} no se mueve desde el {dia}.", "¿Cuándo llega el pedido {e}?",
                   "El seguimiento de {e} no cambia.", "Me dijisteis el {dia} y mi paquete no ha llegado.",
                   "Quiero saber por dónde va el envío {e}.", "¿Va a llegar hoy el paquete {e}?",
                   "El {e} lleva tres días en el centro de Madrid."],
    "danado": ["El paquete {e} ha llegado roto.", "La caja venía aplastada y {cosa} está en dos trozos.",
               "He recibido {cosa} con golpes.", "La caja del {e} estaba abierta y mojada.",
               "Ha llegado {cosa}, pero está rayado y no funciona.", "El contenido del envío {e} está dañado.",
               "Me habéis entregado una caja rota.", "Todo mojado: la caja y {cosa}."],
    "direccion": ["Quiero cambiar la dirección del envío {e}.", "Me he equivocado de calle en el pedido {e}.",
                  "¿Podéis llevar el {e} a otra dirección?", "El portal es el 14, no el 41.",
                  "Falta el piso en la dirección del {e}: es el 3.º B.", "Me he mudado, la dirección nueva es otra.",
                  "El código postal del envío {e} está mal.", "Entregadlo en mi trabajo y no en casa."],
    "recogida": ["Quiero que vengáis a recoger un paquete el {dia}.", "¿A qué hora pasáis a por la devolución?",
                 "Necesito una recogida en casa para devolver {cosa}.", "Nadie vino a recoger el paquete el {dia}.",
                 "¿Cómo pido que recojan {cosa}?", "Cambiadme la recogida al {dia}.",
                 "Tengo tres cajas para enviar, ¿pasáis vosotros?", "El mensajero no ha venido a la recogida."],
    "factura": ["Necesito la factura del envío {e}.", "Me habéis cobrado dos veces el {e}.",
                "¿Por qué me cobráis 6 € de más?", "La factura no lleva mi NIF.", "Quiero que me devolváis el dinero del {e}.",
                "El precio no es el que ponía en la web.", "Mandadme el recibo de {e} para mi empresa.",
                "Hay un cargo en mi tarjeta que no reconozco."],
    "no_recibido": ["Pone entregado y yo no tengo nada.", "El {e} sale como entregado, pero aquí no ha llegado.",
                    "Dice que lo firmó alguien y en casa no había nadie.", "Figura entregado el {dia} y no es verdad.",
                    "Habéis entregado mi paquete a otra persona.", "¿Quién ha recogido el {e}? Yo no he sido.",
                    "Marcado como entregado y el buzón vacío.", "El repartidor puso entregado sin llamar al timbre."],
}
PRUEBA = {
    "donde_esta": ["Sigo esperando {cosa} y nadie me dice nada.", "¿Sabéis algo de lo que pedí la semana pasada?",
                   "La web repite «en camino» desde hace días.", "¿Me quedo en casa esta tarde o no va a venir?",
                   "Ya tendría que tener aquí el {e}."],
    "danado": ["Al sacarlo se ha caído a pedazos.", "Parece que alguien ha pisado el paquete, y por dentro igual.",
               "{cosa} no enciende y el cartón está hundido por un lado.", "Huele a humedad y se deshace.",
               "Con esos agujeros no me extraña que falten piezas."],
    "direccion": ["Puse la casa de mis padres y ahora estoy en la mía.", "Ese número no existe, vivo en la acera de enfrente.",
                  "¿Se puede dejar en la oficina en vez de en mi piso?", "Escribí mal el nombre de la calle.",
                  "Ojo, que me cambio de ciudad el {dia} y el {e} va a la antigua."],
    "recogida": ["Tengo que mandar {cosa} de vuelta, ¿venís a por ello?", "Estuve toda la mañana esperando con la caja preparada.",
                 "¿Puede pasar alguien por mi tienda el {dia} para llevarse unos bultos?",
                 "Quiero devolverlo, pero no puedo acercarme a un punto.", "¿Hay que imprimir algo para que os lo llevéis?"],
    "factura": ["Mi gestor me pide un justificante de lo que pagué.", "En el banco me aparece el importe repetido.",
                "Me salía más barato cuando lo contraté.", "Tiene que ir a nombre de la sociedad, no al mío.",
                "¿Cuándo me hacéis el abono?"],
    "no_recibido": ["Según vosotros lo tengo, y os aseguro que no.", "La firma que aparece no es la mía.",
                    "He preguntado a todos los vecinos y ninguno lo tiene.", "¿A quién se lo disteis?",
                    "Me llegó el aviso de entrega estando yo en la puerta, y allí no vino nadie."],
}


def errata(azar, t):
    """Una letra cambiada de sitio, como cuando se escribe con prisa."""
    i = azar.randrange(1, max(2, len(t) - 2))
    return t[:i] + t[i + 1] + t[i] + t[i + 2:] if t[i].isalpha() and t[i + 1].isalpha() else t


def mensaje(azar, frase):
    t = azar.choice(SALUDOS) + frase + azar.choice(FINALES)
    t = t.format(e=f"CZ-{azar.randrange(10000, 99999)}", dia=azar.choice(DIAS), cosa=azar.choice(COSAS))
    if azar.random() < 0.3:
        t = errata(azar, t)
    return t.lower() if azar.random() < 0.25 else t


def hacer(azar, frases, por_clase):
    filas = [{"texto": mensaje(azar, azar.choice(f)), "tipo": c} for c, f in frases.items() for _ in range(por_clase)]
    azar.shuffle(filas)
    return filas


def main():
    azar = random.Random(5)
    DATOS.mkdir(exist_ok=True)
    for nombre, frases, n in [("entreno", ENTRENO, 200), ("facil", ENTRENO, 40), ("prueba", PRUEBA, 50)]:
        filas = hacer(azar, frases, n)
        (DATOS / f"mensajes_{nombre}.jsonl").write_text("\n".join(json.dumps(f, ensure_ascii=False) for f in filas))
        print(nombre, len(filas), "·", filas[0]["texto"])


if __name__ == "__main__":
    main()
