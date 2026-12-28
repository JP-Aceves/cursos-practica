"""Revisión estructural de un .gitlab-ci.yml, sin servidor de GitLab.

No sustituye al linter de GitLab (que necesita un servidor): solo comprueba que el YAML se lee, que cada
job usa un stage declarado y que cada needs y extends apunta a algo que existe.
Uso: python3 comprobar-gitlab.py <fichero> (necesita PyYAML)
"""
import sys

import yaml

PALABRAS_GLOBALES = {"stages", "workflow", "default", "include", "variables", "spec"}


def stage_de(nombre: str, jobs: dict) -> str | None:
    """El stage de un job, mirando también los jobs de los que hereda con extends."""
    job = jobs[nombre]
    if "stage" in job:
        return job["stage"]
    padres = job.get("extends", [])
    for padre in [padres] if isinstance(padres, str) else padres:
        if padre in jobs and (heredado := stage_de(padre, jobs)):
            return heredado
    return None


def main(ruta: str) -> int:
    with open(ruta, encoding="utf-8") as f:
        doc = yaml.safe_load(f)
    stages = set(doc.get("stages", []))
    jobs = {k: v for k, v in doc.items() if k not in PALABRAS_GLOBALES and isinstance(v, dict)}
    errores = []
    for nombre, job in jobs.items():
        if not nombre.startswith(".") and stage_de(nombre, jobs) not in stages:
            errores.append(f"{nombre}: el stage {stage_de(nombre, jobs)!r} no está en stages")
        for dep in job.get("needs", []):
            destino = dep["job"] if isinstance(dep, dict) else dep
            if destino not in jobs:
                errores.append(f"{nombre}: needs apunta a {destino!r}, que no existe")
        padres = job.get("extends", [])
        for padre in [padres] if isinstance(padres, str) else padres:
            if padre not in jobs:
                errores.append(f"{nombre}: extends apunta a {padre!r}, que no existe")
    visibles = sorted(k for k in jobs if not k.startswith("."))
    print(f"{ruta}: {len(visibles)} jobs ({', '.join(visibles)}), {len(jobs) - len(visibles)} plantillas")
    for e in errores:
        print(f"  ERROR {e}")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
