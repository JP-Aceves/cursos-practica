"""Compara ofertas pieza a pieza, sin mezclar monedas."""
from dataclasses import dataclass


@dataclass
class Oferta:
    nombre: str
    moneda: str
    meses: int               # duración, o 12 si es indefinida
    base_mes: float          # bruto
    bono: float = 0          # solo si está por escrito
    unico: float = 0         # fichaje o ayuda de traslado
    alquiler_mes: float = 0  # lo que te costaría vivir allí

    def seguro(self) -> float:
        return self.base_mes * self.meses

    def total(self) -> float:
        return self.seguro() + self.bono + self.unico

    def tras_alquiler_mes(self) -> float:
        return (self.total() - self.alquiler_mes * self.meses) / self.meses


def comparar(ofertas: list[Oferta]) -> list[Oferta]:
    monedas = {o.moneda for o in ofertas}
    if len(monedas) > 1:
        raise ValueError(f"monedas distintas: {', '.join(sorted(monedas))}")
    return sorted(ofertas, key=Oferta.tras_alquiler_mes, reverse=True)


if __name__ == "__main__":
    # Cifras inventadas para practicar
    a = Oferta("Madrid", "EUR", 6, 1200, alquiler_mes=0)
    b = Oferta("Dublín", "EUR", 3, 2600, unico=900, alquiler_mes=1500)
    for o in comparar([a, b]):
        print(f"{o.nombre:<7} seguro {o.seguro():>6.0f}  total {o.total():>6.0f}"
              f"  al mes tras alquiler {o.tras_alquiler_mes():>5.0f}")
