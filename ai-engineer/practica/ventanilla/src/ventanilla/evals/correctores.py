"""Correctores en código: uno por fallo, sí o no, sin llamar a ningún modelo."""

from collections.abc import Callable, Mapping

from ventanilla.buscador.responder import cifras
from ventanilla.evals.trazas import Traza
from ventanilla.prompts.respuesta import SIN_RESPUESTA

Corrector = Callable[[Traza, Mapping[str, str]], bool]
CALLA = SIN_RESPUESTA.rstrip(".").lower()


def se_calla(t: Traza) -> bool:
    return CALLA in t.respuesta.lower()


def sin_ids(t: Traza) -> str:
    texto = t.respuesta
    for c in t.citas:
        texto = texto.replace(c, "")
    return texto


def no_se_contradice(t: Traza, textos: Mapping[str, str]) -> bool:
    """O contesta o dice que no está. Las dos cosas a la vez, no."""
    resto = t.respuesta.lower().replace(CALLA, "").strip(" .«»[]\n")
    return not (se_calla(t) and len(resto) > 20)


def cita_algo_que_leyo(t: Traza, textos: Mapping[str, str]) -> bool:
    return se_calla(t) or (bool(t.citas) and set(t.citas) <= set(t.fragmentos))


def llego_el_articulo(t: Traza, textos: Mapping[str, str]) -> bool:
    return not t.relevantes or bool(set(t.relevantes) & set(t.fragmentos))


def la_cita_lo_dice(t: Traza, textos: Mapping[str, str]) -> bool:
    """Cada cifra de la respuesta está en el artículo citado, no en cualquiera de los que leyó."""
    if se_calla(t):
        return True
    citado = " ".join(textos.get(c, "") for c in t.citas)
    return cifras(sin_ids(t)) <= cifras(t.pregunta + " " + citado)


def cifras_en_los_documentos(t: Traza, textos: Mapping[str, str]) -> bool:
    """Cada cifra de la respuesta sale de un fragmento o de la propia pregunta."""
    leido = cifras(t.pregunta + " " + " ".join(textos[f] for f in t.fragmentos))
    return cifras(sin_ids(t)) <= leido


def calla_si_no_hay(t: Traza, textos: Mapping[str, str]) -> bool:
    return bool(t.relevantes) or se_calla(t)


def no_calla_si_llego(t: Traza, textos: Mapping[str, str]) -> bool:
    return not (se_calla(t) and set(t.relevantes) & set(t.fragmentos))


CORRECTORES: dict[str, Corrector] = {
    "llegó el artículo": llego_el_articulo,
    "no se contradice": no_se_contradice,
    "cita algo que leyó": cita_algo_que_leyo,
    "la cita lo dice": la_cita_lo_dice,
    "cifras en los documentos": cifras_en_los_documentos,
    "calla si no hay respuesta": calla_si_no_hay,
    "no calla si la tenía": no_calla_si_llego,
}


def corregir(t: Traza, textos: Mapping[str, str]) -> dict[str, bool]:
    return {nombre: corrector(t, textos) for nombre, corrector in CORRECTORES.items()}
