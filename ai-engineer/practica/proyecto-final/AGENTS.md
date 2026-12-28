# Qué es
Dice si un libro se puede renovar, con la norma delante. El diseño está en `docs/diseno.md`; lo pactado, en `criterios.yaml`.

# Antes de decir que has terminado
`make comprobar` sale con código 0. Enseña la salida, no la cuentes.

# Reglas
- Todas las llamadas al modelo pasan por `src/proyecto/responder.py`.
- En los tests no se llama a ningún modelo de verdad.
- No toques `criterios.yaml` ni `evals/casos.jsonl` para que algo pase.
- No leas `.env`. No añadas dependencias sin preguntar.
