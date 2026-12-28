"""Construye los casos de cada problema y compara la solución con una versión lenta."""

import importlib.util
import json
import random
from itertools import combinations, permutations
from pathlib import Path

RAIZ = Path(__file__).parent.parent
A = random.Random(7)


def solucion(nombre):
    spec = importlib.util.spec_from_file_location(nombre, RAIZ / "soluciones" / f"{nombre}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m.resolver


def L(xs):
    return f"{len(xs)}\n{' '.join(map(str, xs))}\n"


def P(ps, cab=""):
    return f"{cab}{len(ps)}\n" + "".join(f"{a} {b}\n" for a, b in ps)


def nums(n, a, b):
    return [A.randint(a, b) for _ in range(n)]


def pares(n, m, largo=None):
    out = []
    for _ in range(n):
        x = A.randint(0, m - 1)
        out.append((x, A.randint(x + 1, min(m, x + (largo or m)))))
    return out


def mapa(f, c, letras):
    return ["".join(A.choice(letras) for _ in range(c)) for _ in range(f)]


def M(m):
    return f"{len(m)} {len(m[0])}\n" + "\n".join(m) + "\n"


# ---------- versiones lentas ----------
def b_asiento(t):
    x = t.split()[1:]
    return next((x[i] for i in range(len(x)) if x[i] in x[:i]), "ninguno")


def b_bonos(t):
    _, s, *x = map(int, t.split())
    ok = [(i, j) for i, j in combinations(range(len(x)), 2) if x[i] + x[j] == s]
    return ok, bool(ok)


def b_racha(t):
    x = t.split()[1:]
    return str(max((j - i for i in range(len(x)) for j in range(i + 1, len(x) + 1)
                    if len(set(x[i:j])) == j - i), default=0))


def b_temas(t):
    _, m, *x = map(int, t.split())
    return str(max((j - i for i in range(len(x)) for j in range(i + 1, len(x) + 1)
                    if sum(x[i:j]) <= m), default=0))


def b_km(t):
    n, q, *d = map(int, t.split())
    p = d[n:]
    return "\n".join(str(sum(d[p[2 * i] - 1:p[2 * i + 1]])) for i in range(q))


def b_saldo(t):
    _, k, *x = map(int, t.split())
    return str(sum(sum(x[i:j]) == k for i in range(len(x)) for j in range(i + 1, len(x) + 1)))


def b_precio(t):
    x = list(map(int, t.split()[1:]))
    return " ".join(str(next((j - i for j in range(i, len(x)) if x[j] > x[i]), 0)) for i in range(len(x)))


def leer(t, k=0):
    d = list(map(int, t.split()))[k:]
    return [(d[1 + 2 * i], d[2 + 2 * i]) for i in range(d[0])]


def b_turnos(t):
    c = sorted(map(list, leer(t)))
    cambia = True
    while cambia:
        cambia = False
        for i, j in combinations(range(len(c)), 2):
            if c[i][0] <= c[j][1] and c[j][0] <= c[i][1]:
                c[i] = [min(c[i][0], c[j][0]), max(c[i][1], c[j][1])]
                del c[j]
                cambia = True
                break
    return "\n".join(f"{a} {b}" for a, b in sorted(c))


def b_hueco(t):
    a, z, d, *_ = map(int, t.split())
    c = leer(t, 3)
    return next((str(x) for x in range(a, z - d + 1)
                 if all(f <= x or i >= x + d for i, f in c)), "no")


def b_salas(t):
    c = leer(t)
    return str(max((sum(i <= x < f for i, f in c) for x in {i for i, _ in c}), default=0))


def b_charlas(t):
    c = leer(t)
    for k in range(len(c), 0, -1):
        for s in combinations(sorted(c), k):
            if all(s[i][1] <= s[i + 1][0] for i in range(k - 1)):
                return str(k)
    return "0"


def b_marcas(t):
    _, k, *x = map(int, t.split())
    return " ".join(map(str, sorted(x, reverse=True)[:k]))


def b_mezclar(t):
    return " ".join(map(str, sorted(v for li in t.splitlines()[1:] for v in list(map(int, li.split()))[1:])))


def b_urgencias(t):
    cola, sal = [], []
    for li in t.splitlines()[1:]:
        if li.startswith("llega"):
            _, n, g = li.split()
            cola.append((n, int(g)))
        elif cola:
            x = max(cola, key=lambda p: p[1])
            cola.remove(x)
            sal.append(x[0])
        else:
            sal.append("nadie")
    return "\n".join(sal)


def b_cables(t):
    def r(x):
        if len(x) < 2:
            return 0
        return min(x[i] + x[j] + r(tuple(sorted([v for k, v in enumerate(x) if k not in (i, j)] + [x[i] + x[j]])))
                   for i, j in combinations(range(len(x)), 2))
    return str(r(tuple(map(int, t.split()[1:]))))


def distancias(m, origenes, libre):
    d = {o: 0 for o in origenes}
    for _ in range(len(m) * len(m[0])):
        for f in range(len(m)):
            for c in range(len(m[0])):
                if libre(m[f][c]):
                    v = [d[x] + 1 for x in ((f + 1, c), (f - 1, c), (f, c + 1), (f, c - 1)) if x in d]
                    if v and min(v) < d.get((f, c), 10**9):
                        d[f, c] = min(v)
    return d


def b_charcos(t):
    m = t.split()[2:]
    quedan = {(f, c) for f, x in enumerate(m) for c, y in enumerate(x) if y == "~"}
    k = 0
    while quedan:
        o = next(iter(quedan))
        quedan -= set(distancias(m, [o], lambda x: x == "~"))
        k += 1
    return str(k)


def b_salida(t):
    m = t.split()[2:]
    o = [(f, c) for f, x in enumerate(m) for c, y in enumerate(x) if y == "T"]
    d = distancias(m, o, lambda x: x != "#")
    s = [v for (f, c), v in d.items() if m[f][c] == "S"]
    return str(min(s)) if s else "no"


def b_rumor(t):
    m = t.split()[2:]
    o = [(f, c) for f, x in enumerate(m) for c, y in enumerate(x) if y == "R"]
    d = distancias(m, o, lambda x: x == "o") if o else {}
    todas = [(f, c) for f, x in enumerate(m) for c, y in enumerate(x) if y == "o"]
    return "no" if any(x not in d for x in todas) else str(max(d.values(), default=0))


def b_orden(t):
    n, k, *d = map(int, t.split())
    r = [(d[2 * i], d[2 * i + 1]) for i in range(k)]
    for p in permutations(range(1, n + 1)):
        if all(p.index(a) < p.index(b) for a, b in r):
            return " ".join(map(str, p))
    return "imposible"


def b_menus(t):
    _, s, *x = map(int, t.split())
    r = sorted(c for k in range(1, len(x) + 1) for c in combinations(sorted(x), k) if sum(c) == s)
    return "\n".join(" ".join(map(str, c)) for c in r) or "ninguno"


def b_equipos(t):
    x = list(map(int, t.split()[1:]))
    return str(min(abs(sum(x) - 2 * sum(c)) for k in range(len(x) + 1) for c in combinations(x, k)))


def b_billetes(t):
    _, s, *x = map(int, t.split())
    hay, k = {0}, 0
    while hay and s not in hay:
        hay = {h + b for h in hay for b in x if h + b <= s}
        k += 1
    return str(k) if s in hay else "no"


def b_guardias(t):
    x = list(map(int, t.split()[1:]))
    return str(max(sum(c[1] for c in s) for k in range(len(x) + 1) for s in combinations(list(enumerate(x)), k)
                   if all(s[i + 1][0] - s[i][0] > 1 for i in range(len(s) - 1))))


def urg(n):
    f = [A.choice(["atiende", "llega"]) for _ in range(n)]
    return f"{n}\n" + "".join("atiende\n" if x == "atiende" else f"llega p{i} {A.randint(1, 5)}\n" for i, x in enumerate(f))


def listas(k, n):
    r = [sorted(nums(A.randint(0, n), -9, 99)) for _ in range(k)]
    return f"{k}\n" + "".join(" ".join(map(str, [len(x), *x])) + "\n" for x in r)


def tesoro(f, c, p="..#"):
    m = [list(x) for x in mapa(f, c, p)]
    m[A.randrange(f)][A.randrange(c)] = "S"
    while True:
        a, b = A.randrange(f), A.randrange(c)
        if m[a][b] != "S" or f * c == 1:
            m[a][b] = "T"
            return M(["".join(x) for x in m])


def grafo(n, k):
    return P([tuple(A.sample(range(1, n + 1), 2)) for _ in range(k)], f"{n} ")


def km(n, q):
    x = nums(n, 0, 40)
    r = [sorted((A.randint(1, n), A.randint(1, n))) for _ in range(q)]
    return f"{n} {q}\n{' '.join(map(str, x))}\n" + "".join(f"{a} {b}\n" for a, b in r)


def K(k, x):
    return f"{len(x)} {k}\n{' '.join(map(str, x))}\n"


def hueco(n):
    return P(pares(n, 100, 25), f"0 100 {A.randint(5, 30)}\n")


# nombre: (patrón, visibles, casos límite, grande, aleatorio pequeño, versión lenta)
T = {
    "asiento-repetido": ("conteo", [L("12A 7C 12A 7C".split()), L(["1A", "1B"])], [L([]), L(["3F"]), L(["A1", "A1"]), L("B C A C B".split())],
                         L([f"{i}Z" for i in range(100000)]), lambda: L([A.choice("ABCDEFGH") for _ in range(A.randint(0, 6))]), b_asiento),
    "dos-bonos": ("dos punteros", [K(50, [10, 15, 20, 30, 45]), K(7, [1, 2, 3])], [K(6, [3]), K(6, [3, 3]), K(-5, [-9, -4, 1, 4]), K(8, [1, 4, 5])],
                  K(10**9, list(range(1, 200001))), lambda: K(A.randint(-5, 20), sorted(A.sample(range(-5, 15), A.randint(1, 7)))), None),
    "racha-variada": ("ventana", [L("nadar correr bici correr".split()), L("correr correr".split())], [L([]), L(["bici"]), L("a b b a".split()), L("a b c d".split())],
                      L([f"d{i % 5000}" for i in range(100000)]), lambda: L([A.choice("abcd") for _ in range(A.randint(0, 9))]), b_racha),
    "temas-seguidos": ("ventana", [K(60, [20, 30, 15, 10, 40]), K(10, [25, 30])], [K(10, []), K(5, [5]), K(100, [10, 10, 10]), K(0, [1, 2])],
                       K(5000, nums(100000, 1, 90)), lambda: K(A.randint(0, 25), nums(A.randint(0, 8), 1, 12)), b_temas),
    "kilometros": ("acumuladas", ["5 2\n8 0 12 5 10\n1 3\n4 4\n", "3 1\n1 2 3\n1 3\n"], ["1 1\n7\n1 1\n", "2 2\n0 0\n1 2\n2 2\n", "3 2\n5 5 5\n3 3\n1 1\n", "4 1\n1 0 0 9\n2 3\n"],
                   km(100000, 50000), lambda: km(A.randint(1, 7), 3), b_km),
    "saldo-exacto": ("acumuladas", [K(5, [2, 3, -1, 1, 5]), K(0, [1, -1])], [K(0, []), K(4, [4]), K(0, [0, 0]), K(-3, [-1, -2, 3, -3])],
                     K(10, nums(100000, -9, 9)), lambda: K(A.randint(-4, 6), nums(A.randint(0, 8), -4, 4)), b_saldo),
    "precio-mayor": ("pila", [L([20, 18, 25, 25, 30]), L([5, 4, 3])], [L([9]), L([1, 2, 3]), L([4, 4, 4]), L([7, 1, 2, 8])],
                     L(list(range(100000, 0, -1))), lambda: L(nums(A.randint(1, 8), 1, 6)), b_precio),
    "etiquetas-cerradas": ("pila", [L("p b /b /p".split()), L("p b /p /b".split())], [L([]), L(["p"]), L(["/p"]), L("p /p b".split())],
                           L(["p"] * 50000 + ["/p"] * 50000), None, None),
    "turnos-juntos": ("intervalos", [P([(9, 11), (15, 17), (10, 12)]), P([(1, 2), (2, 3)])], [P([]), P([(4, 6)]), P([(1, 9), (2, 3)]), P([(5, 6), (5, 6), (1, 2)])],
                      P(pares(100000, 10**9, 9000)), lambda: P(pares(A.randint(0, 6), 25, 6)), b_turnos),
    "primer-hueco": ("intervalos", [P([(600, 660), (540, 570), (690, 720)], "540 840 30\n"), P([(540, 600)], "540 610 30\n")],
                     [P([], "540 600 60\n"), P([], "540 600 61\n"), P([(550, 900)], "540 900 10\n"), P([(540, 700), (550, 560)], "540 800 60\n")],
                     P([(i * 10, i * 10 + 9) for i in range(100000)], "0 1000100 60\n"), lambda: hueco(A.randint(0, 5)), b_hueco),
    "salas": ("montículo", [P([(9, 11), (10, 12), (11, 13)]), P([(9, 10), (10, 11)])], [P([]), P([(1, 2)]), P([(1, 9)] * 3), P([(1, 10), (2, 3), (3, 4), (5, 6)])],
              P(pares(100000, 10**9, 90000)), lambda: P(pares(A.randint(0, 7), 15, 6)), b_salas),
    "charlas": ("intervalos", [P([(9, 12), (10, 11), (11, 12)]), P([(1, 5), (2, 3)])], [P([]), P([(3, 4)]), P([(1, 2)] * 3), P([(1, 100), (2, 4), (4, 9), (8, 12)])],
                P(pares(100000, 10**9, 90000)), lambda: P(pares(A.randint(0, 7), 15, 6)), b_charlas),
    "mejores-marcas": ("montículo", [K(3, [70, 95, 80, 95, 60]), K(1, [4, 8])], [K(1, [5]), K(4, [1, 2]), K(2, [6, 6, 6]), K(2, [-3, -1, -2])],
                       K(10, nums(200000, 0, 10**9)), lambda: K(A.randint(1, 5), nums(A.randint(1, 8), -5, 9)), b_marcas),
    "mezclar-listas": ("montículo", ["3\n3 1 4 9\n2 2 4\n1 7\n", "2\n1 5\n1 3\n"], ["1\n0\n", "2\n0\n2 1 2\n", "2\n2 1 1\n2 1 1\n", "3\n1 -4\n0\n2 -9 0\n"],
                       listas(200, 1000), lambda: listas(A.randint(1, 4), 4), b_mezclar),
    "urgencias": ("montículo", ["5\nllega Ana 2\nllega Leo 5\natiende\nllega Eva 2\natiende\n", "2\natiende\nllega Ana 1\n"],
                  ["1\natiende\n", "4\nllega A 3\nllega B 3\natiende\natiende\n", "3\nllega A 1\natiende\natiende\n", "6\nllega A 1\nllega B 9\nllega C 5\natiende\natiende\natiende\n"],
                  urg(100000), lambda: urg(A.randint(1, 10)), b_urgencias),
    "unir-cables": ("montículo", [L([4, 3, 2, 6]), L([5, 5])], [L([8]), L([1, 1, 1, 1]), L([10, 1, 1]), L([2, 3, 4, 5, 6])],
                    L(nums(100000, 1, 1000)), lambda: L(nums(A.randint(1, 5), 1, 9)), b_cables),
    "charcos": ("rejilla", [M(["~~..", "..~.", "~..~"]), M(["..", ".."])], [M(["~"]), M(["~.~"]), M(["~~", "~~"]), M(["~.", ".~"])],
                M(["~" * 500] * 500), lambda: M(mapa(A.randint(1, 5), A.randint(1, 5), "~.")), b_charcos),
    "salida-cercana": ("rejilla", [M(["T.#", ".#S", "..."]), M(["T#S"])], [M(["TS"]), M(["T....S"]), M(["S.T.S"]), M(["T.", "##", ".S"])],
                       M(["T" + "." * 499] + ["." * 500] * 498 + ["." * 499 + "S"]), lambda: tesoro(A.randint(2, 5), A.randint(2, 5)), b_salida),
    "rumor": ("rejilla", [M(["Roo", "o.o", "ooR"]), M(["R.o"])], [M(["o"]), M(["R"]), M(["."]), M(["oooRooo"])],
              M(["R" + "o" * 399] + ["o" * 400] * 399), lambda: M(mapa(A.randint(1, 4), A.randint(1, 4), "Rooo.")), b_rumor),
    "orden-asignaturas": ("grafo", [P([(1, 3), (2, 3), (3, 4)], "4 "), P([(1, 2), (2, 1)], "2 ")], [P([], "1 "), P([], "3 "), P([(3, 1), (3, 2)], "3 "), P([(1, 2), (2, 3), (3, 2)], "3 ")],
                          P([(i + 1, i) for i in range(1, 50000)], "50000 "), lambda: grafo(A.randint(2, 6), A.randint(0, 6)), b_orden),
    "menus": ("backtracking", [K(10, [5, 3, 2, 8, 7]), K(1, [4, 6])], [K(4, [4]), K(6, [1, 2, 3]), K(100, [1, 2]), K(9, [9, 1, 8, 4, 5])],
              K(60, list(range(1, 60, 3))), lambda: K(A.randint(1, 20), A.sample(range(1, 15), A.randint(1, 7))), b_menus),
    "dos-equipos": ("backtracking", [L([5, 8, 3, 6]), L([10, 1])], [L([7]), L([4, 4]), L([1, 1, 1]), L([9, 2, 2, 2, 3])],
                    L(nums(18, 1, 10**6)), lambda: L(nums(A.randint(1, 8), 1, 20)), b_equipos),
    "billetes": ("dinámica", [K(8, [1, 4, 5]), K(3, [2])], [K(0, [5]), K(7, [7]), K(6, [1, 3, 4]), K(11, [5, 3])],
                 K(10000, [1, 7, 11, 25, 49]), lambda: K(A.randint(0, 25), A.sample(range(1, 10), A.randint(1, 4))), b_billetes),
    "guardias": ("dinámica", [L([60, 100, 60, 30]), L([5, 1, 1, 5])], [L([]), L([9]), L([2, 9]), L([0, 0, 0])],
                 L(nums(100000, 0, 500)), lambda: L(nums(A.randint(0, 9), 0, 20)), b_guardias),
}


def main():
    for nombre, (patron, visibles, limite, grande, azar, lenta) in T.items():
        f = solucion(nombre)
        n = 0
        if azar:
            for _ in range(400):
                e = azar()
                n += 1
                if nombre == "dos-bonos":
                    pares_ok, hay = b_bonos(e)
                    s = f(e)
                    assert (s != "no") == hay, (nombre, e, s)
                    if hay:
                        a, b = map(int, s.split())
                        assert (a - 1, b - 1) in pares_ok, (e, s)
                else:
                    assert f(e).split() == lenta(e).split(), (nombre, e, f(e), lenta(e))
        casos = lambda xs: [{"entrada": e, "salida": f(e)} for e in xs]  # noqa: E731
        extra = [azar() for _ in range(3)] if azar else [L("a b /b c /c /a".split()), L("a /b".split()), L("a a /a /a".split())]
        carpeta = RAIZ / "problemas" / nombre
        carpeta.mkdir(parents=True, exist_ok=True)
        (carpeta / "casos.json").write_text(json.dumps(
            {"patron": patron, "visibles": casos(visibles), "ocultos": casos(limite + extra + [grande])},
            ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{nombre:<20}{patron:<14}{n} al azar bien · visibles:", [c["salida"].replace("\n", " / ") for c in casos(visibles)])


if __name__ == "__main__":
    main()
