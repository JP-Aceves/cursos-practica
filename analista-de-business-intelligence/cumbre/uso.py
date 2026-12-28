"""Lista los cuadros de Metabase con sus visitas y señala los que nadie abre."""
from datetime import UTC, datetime

from montar_metabase import entrar, pedir

DIAS = 90


def main():
    entrar()
    hoy = datetime.now(UTC)
    cuadros = [c for c in pedir("GET", "/api/dashboard") if not c["archived"]]
    for c in sorted(cuadros, key=lambda c: c["last_viewed_at"]):
        dias = (hoy - datetime.fromisoformat(c["last_viewed_at"])).days
        aviso = "preguntar y retirar" if dias > DIAS or not c["view_count"] else ""
        print(f"{c['name']:30} {c['view_count']:4} visitas  hace {dias:3} días  {aviso}")


if __name__ == "__main__":
    main()
