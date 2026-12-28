"""Desplegar sin guardar claves: quién puede entrar con el papel que firma GitHub."""
import time
from fnmatch import fnmatchcase

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

EMISOR = "https://token.actions.githubusercontent.com"
CLAVE = rsa.generate_private_key(public_exponent=65537, key_size=2048)      # la tiene GitHub
OTRA = rsa.generate_private_key(public_exponent=65537, key_size=2048)       # la tiene quien quiere colarse

def firmar(sub, aud="sts.amazonaws.com", clave=CLAVE, minutos=5):
    """Lo que GitHub da a cada ejecución. Dentro va quién es."""
    ahora = int(time.time())
    return jwt.encode({"iss": EMISOR, "sub": sub, "aud": aud, "iat": ahora, "exp": ahora + minutos * 60}, clave, algorithm="RS256")

def entra(papel, sub, aud="sts.amazonaws.com"):
    """Lo que hace AWS: la firma, el emisor, la caducidad, para quién es y de quién es."""
    try:
        datos = jwt.decode(papel, CLAVE.public_key(), algorithms=["RS256"], audience=aud, issuer=EMISOR)
    except jwt.InvalidTokenError as e:
        return f"no: {type(e).__name__}"
    return "sí" if fnmatchcase(datos["sub"], sub) else "no: el dueño no encaja"

# Desde julio de 2026, los repositorios nuevos llevan el número de la cuenta y el del repositorio, que no se heredan.
BUENA = "repo:muelle@123456/tienda@456789:environment:produccion"
REGLAS = {"exacta": BUENA, "todo el repositorio": "repo:muelle@123456/tienda@456789:*", "repo:muelle*": "repo:muelle*"}

def main():
    casos = {"producción": firmar(BUENA), "una propuesta de cambio": firmar("repo:muelle@123456/tienda@456789:pull_request"),
             "otro repositorio nuestro": firmar("repo:muelle@123456/web@456790:environment:produccion"),
             "una cuenta llamada muelle-gratis": firmar("repo:muelle-gratis@999/x@1:pull_request"),
             "otro que se queda el nombre muelle": firmar("repo:muelle@888/tienda@2:environment:produccion")}
    print(f"{'quién llama':<36}" + "".join(f"{r:<21}" for r in REGLAS))
    for quien, papel in casos.items():
        print(f"{quien:<36}" + "".join(f"{entra(papel, r).split(':')[0]:<21}" for r in REGLAS.values()))
    print("\nfirmado con otra clave: ", entra(firmar(BUENA, clave=OTRA), BUENA))
    print("caducado:               ", entra(firmar(BUENA, minutos=-1), BUENA))
    print("hecho para otro destino:", entra(firmar(BUENA, aud="https://github.com/muelle"), BUENA))

if __name__ == "__main__":
    main()
