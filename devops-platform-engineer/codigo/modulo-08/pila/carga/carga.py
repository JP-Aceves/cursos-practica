"""Genera tráfico realista contra Taquilla: listados, un login y compras. Solo biblioteca estándar."""
import http.cookiejar, json, os, random, time, urllib.error, urllib.request

URL = os.environ.get("URL", "http://localhost:3000")
PPS = float(os.environ.get("PETICIONES_POR_SEGUNDO", "10"))
CIUDADES = ["Sevilla", "Madrid", "Valencia", "Bilbao"]
jar = http.cookiejar.CookieJar()
abrir = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar)).open


def pedir(ruta, cuerpo=None, cabeceras=None):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(URL + ruta, data=datos, headers={"content-type": "application/json", **(cabeceras or {})})
    try:
        return abrir(req, timeout=10).status
    except urllib.error.HTTPError as e:
        return e.code
    except OSError:
        return 0


cred = {"email": "carga@example.com", "contrasena": "el tren sale del anden dos"}
pedir("/auth/registro", cred)
pedir("/auth/login", cred)
n = 0
while True:
    r = random.random()
    if r < 0.70:
        pedir("/eventos?ciudad=" + random.choice(CIUDADES))
    elif r < 0.85:
        pedir("/eventos")
    elif r < 0.95:
        n += 1
        pedir("/compras", {"eventoId": random.randint(1, 10), "cantidad": 1}, {"Idempotency-Key": f"carga-{os.getpid()}-{time.time_ns()}-{n}"})
    elif r < 0.98:
        pedir("/compras")
    else:
        pedir("/no-existe")
    time.sleep(random.expovariate(PPS))
