"""Dos personas, la misma pista y la misma hora: la restricción decide."""

import sqlite3

db = sqlite3.connect(":memory:")
db.execute("""create table reserva (
    pista integer, hora text, usuario text,
    unique (pista, hora))""")
for usuario in ("ana", "luis"):
    try:
        db.execute("insert into reserva values (3, '2027-01-11 08:00', ?)", (usuario,))
        print(usuario, "201 reservada")
    except sqlite3.IntegrityError:
        print(usuario, "409 ya está cogida")
