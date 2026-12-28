"""Estimación para las reservas del polideportivo. Los supuestos son inventados."""

DIA = 86_400
usuarios = 200_000
reservas_por_usuario = 0.5
consultas_por_reserva = 20
bytes_por_reserva = 300
pico = 5

escrituras = usuarios * reservas_por_usuario / DIA
lecturas = escrituras * consultas_por_reserva
gb = usuarios * reservas_por_usuario * bytes_por_reserva * 365 / 1e9
print(f"escrituras: {escrituras:.1f}/s, en pico {escrituras * pico:.0f}/s")
print(f"lecturas: {lecturas:.0f}/s, en pico {lecturas * pico:.0f}/s")
print(f"almacén: {gb:.0f} GB al año")
