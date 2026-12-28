"""Lo que Compás promete sobre una foto de los lunes."""

import pandera.pandas as pa

SOCIOS = pa.DataFrameSchema(
    {
        "socio": pa.Column("int64", pa.Check.ge(0)),
        "semana": pa.Column("datetime64", coerce=True),
        "centro": pa.Column("int64", pa.Check.in_range(1, 14)),
        "edad": pa.Column("int64", pa.Check.in_range(14, 100)),
        "plan": pa.Column(checks=pa.Check.isin(["basica", "completa", "familiar"])),
        "cuota": pa.Column("float64", pa.Check.in_range(10, 100)),
        "meses": pa.Column("float64", pa.Check.ge(0)),
        "visitas_4s": pa.Column("int64", pa.Check.in_range(0, 84)),
        "visitas_previas_4s": pa.Column("int64", pa.Check.in_range(0, 84)),
        "dias_sin_venir": pa.Column("int64", pa.Check.in_range(0, 90)),
        "pagos_fallidos": pa.Column("int64", pa.Check.ge(0)),
    },
    unique=["socio", "semana"],
    strict=True,
)
