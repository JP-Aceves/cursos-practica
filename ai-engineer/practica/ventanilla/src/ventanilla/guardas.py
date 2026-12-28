"""Controles fuera del modelo: datos personales a la entrada y enlaces a la salida."""

import re
from collections.abc import Collection
from functools import lru_cache

from presidio_analyzer import (
    AnalyzerEngine,
    Pattern,
    PatternRecognizer,
    RecognizerRegistry,
)
from presidio_analyzer.nlp_engine import NlpEngineProvider
from presidio_analyzer.predefined_recognizers import (
    EmailRecognizer,
    EsNieRecognizer,
    EsNifRecognizer,
    IbanRecognizer,
    SpacyRecognizer,
)

# Los móviles y fijos españoles, con o sin espacios. El 900 de secretaría no es un dato de nadie.
TELEFONO = PatternRecognizer(
    supported_entity="PHONE_NUMBER", supported_language="es",
    patterns=[Pattern("teléfono", r"(?<!\d)(?:\+34 ?)?(?!90[0-2])[6-9](?:[ .-]?\d){8}(?!\d)", 0.6)])
QUE_TAPAR = {"PERSON": "NOMBRE", "ES_NIF": "DNI", "ES_NIE": "NIE", "EMAIL_ADDRESS": "CORREO", "PHONE_NUMBER": "TELÉFONO",
             "IBAN_CODE": "CUENTA"}


@lru_cache(maxsize=1)
def detector() -> AnalyzerEngine:
    """El modelo de castellano se baja una vez: huggingface.co/spacy/es_core_news_md."""
    from huggingface_hub import snapshot_download

    ruta = snapshot_download("spacy/es_core_news_md", ignore_patterns=["*.whl"])
    lengua = NlpEngineProvider(nlp_configuration={
        "nlp_engine_name": "spacy", "models": [{"lang_code": "es", "model_name": ruta}]}).create_engine()
    lista = RecognizerRegistry(supported_languages=["es"], recognizers=[
        SpacyRecognizer(supported_language="es"), EsNifRecognizer(), EsNieRecognizer(),
        EmailRecognizer(supported_language="es"), IbanRecognizer(supported_language="es"), TELEFONO])
    return AnalyzerEngine(nlp_engine=lengua, registry=lista, supported_languages=["es"])


def tapar(texto: str) -> str:
    """Cambia cada dato por su clase. Si dos hallazgos se pisan, gana el más seguro y luego el más largo."""
    hallazgos = detector().analyze(texto, language="es", entities=list(QUE_TAPAR), score_threshold=0.4)
    puestos: list[tuple[int, int, str]] = []
    for h in sorted(hallazgos, key=lambda h: (-h.score, h.start - h.end)):
        if all(h.end <= i or h.start >= f for i, f, _ in puestos):
            puestos.append((h.start, h.end, QUE_TAPAR[h.entity_type]))
    for i, f, clase in sorted(puestos, reverse=True):
        texto = f"{texto[:i]}[{clase}]{texto[f:]}"
    return texto


def sin_enlaces_ajenos(texto: str, permitidos: Collection[str]) -> str:
    """Quita imágenes y enlaces a sitios que no son los tuyos: una imagen se carga sola y puede llevarse datos."""
    texto = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", texto)
    return re.sub(r"https?://([^\s/)\]]+)[^\s)\]]*",
                  lambda m: m[0] if m[1].lower() in permitidos else "[enlace quitado]", texto)
