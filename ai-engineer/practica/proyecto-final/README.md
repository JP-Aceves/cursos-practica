# Plantilla del proyecto final

Una aplicación mínima que ya cumple el ciclo entero: criterios pactados, casos, una puerta que los comprueba y un documento de diseño por rellenar. Empieza con reglas, sin modelo: es lo que tu IA tiene que superar.

    uv sync
    make comprobar

La primera vez **falla a propósito**: hay un caso que las reglas contestan mal. Encuéntralo.

- `docs/entrevista.md`: las preguntas para la primera reunión.
- `criterios.yaml`: lo pactado, con un número y qué pasa si no se llega.
- `evals/casos.jsonl`: los casos. Empieza con veinte tuyos.
- `docs/diseno.md`: el documento de diseño.
- `AGENTS.md`: lo que tiene que saber tu asistente de código.
