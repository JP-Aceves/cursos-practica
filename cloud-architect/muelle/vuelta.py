"""Dos filtros y un detalle: uno recuerda la conversación y el otro no."""

def grupo(entrada, puerto, _origen):
    """Grupo de seguridad: si dejó entrar la pregunta, deja salir la respuesta."""
    return puerto in entrada

def lista(reglas, puerto):
    """Lista de la subred: por orden, y la primera que encaja decide."""
    for _, desde, hasta, permite in sorted(reglas):
        if desde <= puerto <= hasta:
            return permite
    return False

def conversa(entrada, salida, puerto, origen=51515):
    """La pregunta entra al puerto; la respuesta sale al puerto de quien preguntó, que es alto y al azar."""
    if not lista(entrada, puerto):
        return "la pregunta no entra"
    return "conversan" if lista(salida, origen) else "la pregunta entra y la respuesta no sale"

def main():
    solo_443 = [(100, 443, 443, True)]
    print("grupo, solo entrada 443:           ", "conversan" if grupo({443}, 443, 51515) else "no")
    print("lista, 443 en los dos sentidos:    ", conversa(solo_443, solo_443, 443))
    print("lista, con la vuelta abierta:      ", conversa(solo_443, [(100, 1024, 65535, True)], 443))
    print("lista, prohibir antes que permitir:", conversa([(90, 443, 443, False)] + solo_443, [(100, 1024, 65535, True)], 443))
    print("lista, prohibir después:           ", conversa(solo_443 + [(110, 443, 443, False)], [(100, 1024, 65535, True)], 443))

if __name__ == "__main__":
    main()
