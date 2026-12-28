"""Hablar con un modelo que corre en tu ordenador."""

import os

from openai import OpenAI

DONDE = os.environ.get("PUENTE_LLM", "http://localhost:8081/v1")
MODELO = os.environ.get("PUENTE_MODELO", "granite-4.1-3b-Q4_K_M")


def pregunta(sistema, usuario, calor=0.0, largo=160, semilla=0) -> str:
    cliente = OpenAI(base_url=DONDE, api_key="no-hace-falta")
    r = cliente.chat.completions.create(
        model=MODELO,
        temperature=calor,
        max_tokens=largo,
        seed=semilla,
        messages=[
            {"role": "system", "content": sistema},
            {"role": "user", "content": usuario},
        ],
    )
    return r.choices[0].message.content.strip()
