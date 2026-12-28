import sys

from compas import config, datos, esquema


def main() -> None:
    p = config.leer()["datos"]
    fotos, bajas = datos.leer(config.crudo(), p["hoy"])
    if f"{fotos.semana.max():%Y-%m-%d}" != p["hoy"]:
        sys.exit(
            f"falta la foto del {p['hoy']}: la última es del {fotos.semana.max():%d/%m}"
        )
    esquema.SOCIOS.validate(fotos, lazy=True)
    tabla = datos.etiquetar(fotos, bajas, p["hoy"], p["plazo_dias"])
    entreno, prueba = datos.partir(tabla, p["semanas_prueba"], p["plazo_dias"])
    listo = config.listo()
    listo.mkdir(parents=True, exist_ok=True)
    entreno.to_parquet(listo / "entreno.parquet", index=False)
    prueba.to_parquet(listo / "prueba.parquet", index=False)
    print(
        f"entreno {len(entreno)} filas hasta {entreno.semana.max():%d/%m}, "
        f"prueba {len(prueba)} desde {prueba.semana.min():%d/%m}"
    )


if __name__ == "__main__":
    main()
