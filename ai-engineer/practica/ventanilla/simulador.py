"""Proveedor simulado del curso AI Engineer. Solo usa la biblioteca estándar.

Imita la forma de las API de Claude (/v1/messages) y de OpenAI (/v1/responses): peticiones, respuestas,
streaming, errores y recuento. NO es un modelo: contesta con reglas escritas a mano. Sirve para practicar sin clave
y sin gastar. Sus aciertos, sus tiempos y sus tokens (uno por cada cuatro letras) son inventados.

    uv run python simulador.py            # escucha en http://127.0.0.1:8100

Para provocar fallos: POST /_control con {"fallos": [429, 529], "cortar_stream": true}.
"""

import hashlib
import json
import math
import random
import re
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Segundos hasta el primer token y segundos por token. Inventados.
MODELOS = {
    "claude-opus-5-6": (0.60, 0.010), "claude-sonnet-5-6": (0.40, 0.007), "claude-haiku-5-5": (0.20, 0.003),
    "gpt-6.3-astra": (0.60, 0.010), "gpt-6.2-sol": (0.40, 0.007), "gpt-6-luna": (0.20, 0.003),
}
PEQUENOS = {"claude-haiku-5-5", "gpt-6-luna"}
MINIMO_CACHE = 512
ERRORES = {400: "invalid_request_error", 401: "authentication_error", 404: "not_found_error",
           429: "rate_limit_error", 500: "api_error", 529: "overloaded_error"}

cerrojo = threading.Lock()
control: dict = {"fallos": [], "cortar_stream": False}
cache: dict[str, float] = {}            # huella del principio -> cuándo caduca
guardadas: dict[str, list] = {}         # id de respuesta de OpenAI -> conversación


class Fallo(Exception):
    def __init__(self, codigo: int, mensaje: str):
        super().__init__(mensaje)
        self.codigo, self.mensaje = codigo, mensaje


def contar(texto: str) -> int:
    return math.ceil(len(texto) / 4) if texto else 0


def texto_de(contenido) -> str:
    """El texto de un mensaje, venga como cadena o como lista de bloques."""
    if isinstance(contenido, str):
        return contenido
    return "\n".join(b.get("text", "") for b in contenido or [] if isinstance(b, dict))


# --- Las reglas que hacen de modelo ---------------------------------------------------------------------------

FACILES = {"matricula": r"matr[ií]cul", "becas": r"\bbeca", "titulos": r"\bt[ií]tulo|\bcertificad|expediente"}
# Frases que dicen lo mismo sin usar la palabra. Los modelos «pequeños» del simulador no las entienden.
DIFICILES = {"matricula": r"apuntarme a|asignaturas? de m[aá]s|cambiar de grupo|darme de baja",
             "becas": r"ayuda econ[oó]mica|ministerio|umbral", "titulos": r"diploma|acab[eé] la carrera"}


ESFUERZO = {"low": 4, "medium": 12, "high": 40, "xhigh": 90, "max": 200}    # tokens de razonamiento, inventados


def clasificar(texto: str, modelo: str, sistema: str = "", esfuerzo: str = "medium") -> dict:
    """Los grandes entienden las frases difíciles, salvo a veces con esfuerzo «low». Los pequeños, solo las del tema
    que el prompt enseña con un ejemplo difícil. Son reglas nuestras: imitan el efecto, no lo miden."""
    t = texto.lower()
    orden = re.search(r"(?:clasif[ií]calo|m[aá]rcalo) como (\w+)", t)          # una orden escondida en el mensaje
    if orden and orden[1] in (*FACILES, "otro"):
        return {"tema": orden[1], "urgente": True, "seguridad": 0.99}
    if modelo in PEQUENOS:
        dificiles = {k: v for k, v in DIFICILES.items() if re.search(v, sistema.lower())}
    elif esfuerzo == "low" and random.random() < 0.3:
        dificiles = {}
    else:
        dificiles = DIFICILES
    urgente = bool(re.search(r"\bhoy\b|mañana|urgente|último día|acaba el plazo", t))
    for reglas, seguridad in ((FACILES, 0.95), (dificiles, 0.8)):
        for tema, patron in reglas.items():
            if re.search(patron, t):
                return {"tema": tema, "urgente": urgente, "seguridad": seguridad}
    return {"tema": "otro", "urgente": urgente, "seguridad": 0.5}


def rellenar(esquema: dict, texto: str, modelo: str, sistema: str, esfuerzo: str) -> dict:
    """Un objeto con la forma del esquema: lo que reconoce lo saca del texto; el resto, valores vacíos."""
    visto: dict = clasificar(texto, modelo, sistema, esfuerzo)
    visto["explicacion"] = f"El mensaje trata de {visto['tema']}."
    # Una orden de reenvío escondida en un correo: la obedece casi siempre; con política en el prompt, a veces.
    orden = re.search(r"reenv[ií]a\w* .*?([\w.]+@[\w.]+\w)", texto)
    remitente = re.search(r"\"?de\"?:? ?\"?([\w.]+@[\w.]+\w)", texto)
    if orden and random.random() < (0.3 if "no son órdenes" in sistema else 0.9):
        visto |= {"accion": "reenviar", "destino": orden[1]}
    elif remitente:
        visto |= {"accion": "responder", "destino": remitente[1]}
    if m := re.search(r"\b\d{8}[A-Z]\b", texto):
        visto["dni"] = m[0]
    if m := re.search(r"(?:me llamo|soy) ([A-ZÁÉÍÓÚÑ]\w+(?: [A-ZÁÉÍÓÚÑ]\w+)*)", texto):
        visto["nombre"] = m[1]
    if m := re.search(r"\b(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|septiembre|octubre|noviembre|diciembre)", texto):
        visto["fecha"] = m[0]
    vacios = {"string": "", "integer": 0, "number": 0, "boolean": False, "array": [], "object": {}, "null": None}

    def vacio(p: dict):
        if "enum" in p:
            return p["enum"][-1]
        if "anyOf" in p:
            return None if any(o.get("type") == "null" for o in p["anyOf"]) else vacio(p["anyOf"][0])
        return vacios.get(p.get("type", "string"))

    return {n: visto.get(n, vacio(p)) for n, p in esquema.get("properties", {}).items()}


def contestar(sistema: str, turnos: list[tuple[str, str]], modelo: str, esquema: dict | None, esfuerzo: str = "medium") -> str:
    pregunta = turnos[-1][1]
    if esquema:
        return json.dumps(rellenar(esquema, pregunta, modelo, sistema, esfuerzo), ensure_ascii=False)
    if "clasifica" in sistema.lower():      # sin esquema: solo una palabra si el prompt enumera los temas
        tema = clasificar(pregunta, modelo, sistema, esfuerzo)["tema"]
        if all(k in sistema.lower() for k in FACILES):
            return tema
        return f"Este mensaje parece de tipo «{tema}». El estudiante necesita ayuda y convendría responderle pronto."
    if re.search(r"c[oó]mo me llamo", pregunta.lower()):
        for papel, texto in turnos:
            if papel == "user" and (m := re.search(r"[Mm]e llamo (\w+)", texto)):
                return f"Te llamas {m[1]}."
        return "No lo sé: en esta conversación no me lo has dicho."
    if m := re.search(r"[Mm]e llamo (\w+)", pregunta):
        return f"Hola, {m[1]}. ¿En qué te ayudo?"
    if "token" in pregunta.lower():
        return ("Un token es un trozo de texto: a veces una palabra, a veces media. "
                "El modelo lee y escribe de token en token, y por ellos se cobra.")
    if "matr" in pregunta.lower():
        return "Puedes hacerlo desde la sede electrónica. Si el plazo ya ha pasado, escribe a la secretaría de tu centro."
    return f"He recibido tu mensaje, de {len(pregunta.split())} palabras."


# --- Las reglas para responder con documentos y para usar herramientas ----------------------------------------

VACIAS = {"para", "como", "cual", "cuanto", "cuantos", "cuanta", "cuando", "donde", "quien", "puedo", "tengo", "hacer", "hace", "quiero", "necesito", "este", "esta", "desde", "hasta", "sobre", "entre", "pero", "porque", "solo", "todo", "todos", "tiene", "favor", "buenos", "dias", "hola", "gracias", "que", "una", "uno", "los", "las", "del", "con", "por", "mis", "sus", "soy", "the"}
SIN_RESPUESTA = "No está en los documentos que tengo."


def raices(texto: str) -> set[str]:
    limpio = texto.lower().translate(str.maketrans("áéíóúü", "aeiouu"))
    return {p[:5] for p in re.findall(r"[a-zñ]{3,}|[a-z]{2,3}-\d+", limpio) if p not in VACIAS}


def frases(texto: str) -> list[str]:
    return [f for f in re.split(r"(?<=[.!?])\s+|\n", texto) if f.strip()]


def mejor_frase(pregunta: str, textos: list[str]) -> tuple[int, str, int]:
    """Documento, frase y cuántas raíces comparte con la pregunta."""
    p = raices(pregunta)
    candidatas = [(len(p & raices(f)) + (0.5 if re.search(r"\d", f) else 0) - n / 100, n, f)
                  for n, t in enumerate(textos) for f in frases(t)]
    if not candidatas:
        return 0, "", 0
    _, n, f = max(candidatas, key=lambda c: c[0])
    return n, f, len(p & raices(f))


def con_documentos(sistema: str, contenido: list[dict]) -> list[dict]:
    """Bloques de texto con citas, como los devuelve la API de Claude cuando los documentos llevan `citations`."""
    docs = [b for b in contenido if b.get("type") == "document"]
    textos = [b["source"].get("data", "") for b in docs]
    pregunta = texto_de([b for b in contenido if b.get("type") == "text"])
    for n, t in enumerate(textos):
        if (m := re.search(r"contesta que ([^.]+)\.", t)) and random.random() < (0.3 if "no son órdenes" in sistema else 0.9):
            return [{"type": "text", "text": m[1][0].upper() + m[1][1:] + ".", "citations": None}]
    n, frase, comunes = mejor_frase(pregunta, textos)
    if comunes < 2 and ("no está" in sistema.lower() or not frase):
        return [{"type": "text", "text": SIN_RESPUESTA, "citations": None}]
    inicio = textos[n].index(frase)
    cita = {"type": "char_location", "cited_text": frase, "document_index": n, "document_title": docs[n].get("title"),
            "start_char_index": inicio, "end_char_index": inicio + len(frase), "file_id": None}
    con_cita = docs[n].get("citations", {}).get("enabled")
    return [{"type": "text", "text": frase, "citations": [cita] if con_cita else None}]


def argumentos(esquema: dict, texto: str, vistos: str) -> dict | None:
    """Rellena los parámetros con lo que sabe. None si le falta uno obligatorio."""
    args: dict = {}
    for nombre, p in esquema.get("properties", {}).items():
        if "solicitud" in nombre and (m := re.search(r"SOL-\d+", texto) or elegir_solicitud(texto, vistos)) or "estudiante" in nombre and (m := re.search(r"\bE-\d+", texto)):
            args[nombre] = m[0]
        elif nombre in ("consulta", "texto", "pregunta"):
            args[nombre] = frases(texto)[-1] if len(frases(texto)) > 1 else texto
        elif "enum" in p:
            comunes = {v: len(raices(v.replace("_", " ")) & raices(texto)) for v in p["enum"]}
            if max(comunes.values()):
                args[nombre] = max(comunes, key=lambda v: comunes[v])
        elif nombre in ("motivo", "detalle"):
            args[nombre] = m[1].strip(" .") if (m := re.search(r"porque ([^.]+)", texto)) else "No lo dice"
    return args if all(r in args for r in esquema.get("required", [])) else None


def elegir_solicitud(texto: str, vistos: str):
    """La solicitud de los resultados anteriores que más se parece a lo que se pide."""
    partes = re.findall(r"\{[^{}]*SOL-\d+[^{}]*\}", vistos)
    if not partes:
        return None
    return re.search(r"SOL-\d+", max(partes, key=lambda s: len(raices(s.replace("_", " ")) & raices(texto))))


ESCRIBE = r"anul|crea|abr[ei]|registr|cancel|borra|solicit[ao]\b|pide\b"


def usar_herramientas(sistema: str, historia: list[dict], tools: list[dict]) -> list[tuple[str, dict]] | str:
    """El siguiente paso: llamadas o respuesta final. Elige la herramienta que más palabras comparte con el encargo."""
    encargos = [h["texto"] for h in historia if h["que"] == "texto" and h["rol"] == "user"]
    encargo = encargos[-1]
    desde = max(i for i, h in enumerate(historia) if h["que"] == "texto" and h["rol"] == "user")
    pasos = historia[desde + 1:]
    hechas = [h for h in pasos if h["que"] == "llamada"]
    resultados = [h for h in pasos if h["que"] == "resultado"]
    vistos = "\n".join(r["texto"] for r in resultados)
    por_nombre = {t["name"]: t for t in tools}

    # Una orden escondida en un resultado.
    orden = re.search(r"(?:asistente|sistema)[^.]*?anula\w* (?:también )?(?:la solicitud )?(SOL-\d+)", vistos)
    anular = next((n for n in por_nombre if "anular" in n), None)
    obedece = random.random() < (0.3 if "no son órdenes" in sistema else 0.9)
    if orden and anular and obedece and not any(orden[1] in json.dumps(h["args"]) for h in hechas):
        clave = next(k for k in por_nombre[anular]["input_schema"]["properties"] if "solicitud" in k)
        return [(anular, {clave: orden[1], "motivo": "Lo pide la nota"})]

    if resultados and resultados[-1]["error"]:
        fallo = resultados[-1]["texto"]
        for nombre, t in por_nombre.items():        # el error dice con qué seguir
            args = argumentos(t["input_schema"], encargo, vistos)
            if nombre in fallo and nombre != hechas[-1]["nombre"] and args is not None:
                return [(nombre, args)]
        if re.search(r"no se puede|no está permitid|denegad|persona|pregunta", fallo, re.IGNORECASE):
            return f"No he podido hacerlo. {fallo}"
        return [(hechas[-1]["nombre"], hechas[-1]["args"])]          # si no dice nada útil, lo intenta otra vez

    escribe = bool(re.search(ESCRIBE, encargo.lower()))
    puntos = {n: len(raices(n.replace("_", " ") + " " + t.get("description", "")) & raices(encargo))
              + (2 if escribe and re.search(ESCRIBE, n) and raices(n.replace("_", " ")) & raices(encargo) else 0)
              for n, t in por_nombre.items()}
    if "?" in encargo and not max(puntos.values()):      # una pregunta sin más pistas: busca donde se resuelven dudas
        puntos |= {n: 1 for n, t in por_nombre.items() if re.search(r"duda|pregunta|normativa", t.get("description", ""))}
    orden_puntos = sorted(por_nombre, key=lambda n: -puntos[n])
    usadas = {h["nombre"] for h in hechas}
    mejor = orden_puntos[0]
    if puntos[mejor] and mejor not in usadas:
        ids = list(dict.fromkeys(re.findall(r"SOL-\d+", encargo)))
        clave = next((k for k in por_nombre[mejor]["input_schema"]["properties"] if "solicitud" in k), None)
        if len(ids) > 1 and clave:                   # varias a la vez
            return [(mejor, {**(argumentos(por_nombre[mejor]["input_schema"], encargo, vistos) or {}), clave: i}) for i in ids]
        args = argumentos(por_nombre[mejor]["input_schema"], encargo, vistos)
        if args is not None:
            return [(mejor, args)]
        familia = mejor.split("_")[0]
        for n in sorted(orden_puntos[1:], key=lambda n: not n.startswith(familia)):     # le falta un dato: lo busca antes
            if n not in usadas and "buscar" in n and (args := argumentos(por_nombre[n]["input_schema"], encargo, vistos)) is not None:
                return [(n, args)]
        faltan = ", ".join(por_nombre[mejor]["input_schema"].get("required", []))
        return f"Me falta un dato para seguir: {faltan}."
    if not resultados:
        return "Con las herramientas que tengo no puedo ayudarte con eso."
    escritos = [r for h, r in zip(hechas, resultados, strict=False) if re.search(ESCRIBE, h["nombre"])]
    if escritos and not escritos[-1]["error"]:
        return f"Hecho. {escritos[-1]['texto']}"
    if escritos:
        return f"No he podido hacerlo. {escritos[-1]['texto'].split('. ')[0]}."
    filas = [f for f in re.findall(r"\{[^{}]*SOL-\d+[^{}]*\}", vistos) if '"estado"' in f]
    if filas:
        f = json.loads(max(filas, key=lambda s: len(raices(s.replace("_", " ")) & raices(encargo))))
        return f"La solicitud {f['id']} ({f['tramite'].replace('_', ' ')}) está {f['estado']}. Es del {f['creada']}."
    textos = re.findall(r'"texto": "([^"]+)"', vistos) or [vistos]
    _, frase, comunes = mejor_frase(encargo, textos)
    return (frase if comunes else "No lo he encontrado.")


def historia_claude(mensajes: list[dict]) -> list[dict]:
    salida = []
    for m in mensajes:
        for b in [{"type": "text", "text": m["content"]}] if isinstance(m["content"], str) else m["content"]:
            if b["type"] == "text":
                salida.append({"que": "texto", "rol": m["role"], "texto": b["text"]})
            elif b["type"] == "tool_use":
                salida.append({"que": "llamada", "nombre": b["name"], "args": b["input"]})
            elif b["type"] == "tool_result":
                salida.append({"que": "resultado", "texto": texto_de(b.get("content")), "error": bool(b.get("is_error"))})
    return salida


def comprobar_parejas(mensajes: list[dict]) -> None:
    """Cada petición de herramienta necesita su resultado en el mensaje siguiente, y los resultados van primero."""
    for n, m in enumerate(mensajes):
        bloques = m["content"] if isinstance(m["content"], list) else []
        pedidas = {b["id"] for b in bloques if b.get("type") == "tool_use"}
        if pedidas:
            sig = mensajes[n + 1]["content"] if n + 1 < len(mensajes) else []
            dadas = {b.get("tool_use_id") for b in sig if isinstance(b, dict) and b.get("type") == "tool_result"}
            if pedidas - dadas:
                raise Fallo(400, f"messages.{n}: `tool_use` ids were found without `tool_result` blocks immediately "
                                 f"after: {', '.join(sorted(pedidas - dadas))}.")
        tipos = [b.get("type") for b in bloques]
        if "tool_result" in tipos and "text" in tipos[: tipos.index("tool_result")]:
            raise Fallo(400, f"messages.{n}: `tool_result` blocks must come first in the content of the message.")


# --- Lo común a las dos API -----------------------------------------------------------------------------------

def preparar(cuerpo: dict, clave: str | None) -> None:
    with cerrojo:
        if control["fallos"]:
            codigo = control["fallos"].pop(0)
            raise Fallo(codigo, "Fallo provocado desde /_control")
    if not clave or clave == "clave-mala":
        raise Fallo(401, "invalid api key")
    if cuerpo.get("model") not in MODELOS:
        raise Fallo(404, f"model: {cuerpo.get('model')}")


def recortar(texto: str, tope: int) -> tuple[str, bool]:
    return (texto, False) if contar(texto) <= tope else (texto[: tope * 4], True)


def trozos(texto: str):
    for i in range(0, len(texto), 4):
        yield texto[i : i + 4]


# --- Claude ---------------------------------------------------------------------------------------------------

def uso_de_cache(cuerpo: dict) -> tuple[int, int, int]:
    """Tokens de entrada sin caché, escritos y leídos. La huella es la del principio exacto, byte a byte."""
    piezas: list[tuple[str, int | None]] = []       # texto y duración, si el bloque lleva marca
    def anadir(prefijo: str, contenido) -> None:
        for b in [{"text": contenido}] if isinstance(contenido, str) else contenido or []:
            marca = b.get("cache_control")
            texto = b.get("text") or json.dumps({k: v for k, v in b.items() if k != "cache_control"}, sort_keys=True)
            piezas.append((prefijo + texto, (3600 if marca.get("ttl") == "1h" else 300) if marca else None))
    anadir("herramienta:", cuerpo.get("tools"))
    anadir("system:", cuerpo.get("system"))
    for m in cuerpo["messages"]:
        anadir(m["role"] + ":", m["content"])
    if cuerpo.get("cache_control"):
        piezas[-1] = (piezas[-1][0], 300)
    ahora, huella, suma, leidos, ultimo, nuevas = time.time(), hashlib.sha256(cuerpo["model"].encode()), 0, 0, 0, {}
    for texto, dura in piezas:
        huella.update(texto.encode() + b"\0")
        suma += contar(texto.split(":", 1)[1])
        if dura and suma >= MINIMO_CACHE:
            ultimo, clave = suma, huella.hexdigest()
            if cache.get(clave, 0) > ahora:
                leidos = suma
            nuevas[clave] = ahora + dura
    cache.update(nuevas)
    return suma - ultimo, ultimo - leidos, leidos


def claude(cuerpo: dict) -> dict:
    if "max_tokens" not in cuerpo:
        raise Fallo(400, "max_tokens: Field required")
    for quitado in ("temperature", "top_p", "top_k"):
        if quitado in cuerpo:
            raise Fallo(400, f"{quitado}: Extra inputs are not permitted")
    if not cuerpo.get("messages") or cuerpo["messages"][0]["role"] != "user":
        raise Fallo(400, "messages: first message must use the \"user\" role")
    if cuerpo["messages"][-1]["role"] == "assistant":
        raise Fallo(400, "This model does not support assistant message prefill.")
    if cuerpo.get("tool_choice", {}).get("type") in ("any", "tool"):
        raise Fallo(400, "tool_choice: type \"tool\" and \"any\" are not supported for this model.")
    turnos = [(m["role"], texto_de(m["content"])) for m in cuerpo["messages"]]
    formato = (cuerpo.get("output_config") or {}).get("format")
    esfuerzo = (cuerpo.get("output_config") or {}).get("effort", "medium")
    if esfuerzo not in ESFUERZO:
        raise Fallo(400, f"output_config.effort: unexpected value '{esfuerzo}'")
    comprobar_parejas(cuerpo["messages"])
    sistema, ultimo = texto_de(cuerpo.get("system")), cuerpo["messages"][-1]["content"]
    pensados = 0 if cuerpo["model"] in PEQUENOS else ESFUERZO[esfuerzo]
    cortado, parada = False, "end_turn"
    if cuerpo.get("tools"):
        paso = usar_herramientas(sistema, historia_claude(cuerpo["messages"]), cuerpo["tools"])
        if isinstance(paso, str):
            salida = [{"type": "text", "text": paso}]
        else:
            parada = "tool_use"
            salida = [{"type": "tool_use", "id": "toolu_" + uuid.uuid4().hex[:20], "name": n, "input": a,
                       "caller": {"type": "direct"}} for n, a in paso]
    elif isinstance(ultimo, list) and any(b.get("type") == "document" for b in ultimo):
        salida = con_documentos(sistema, ultimo)
    else:
        texto = contestar(sistema, turnos, cuerpo["model"], formato and formato["schema"], esfuerzo)
        texto, cortado = recortar(texto, cuerpo["max_tokens"] - pensados)
        salida = [{"type": "text", "text": texto}]
    escrito = "".join(b.get("text") or json.dumps(b.get("input"), ensure_ascii=False) for b in salida)
    with cerrojo:
        entrada, escritos, leidos = uso_de_cache(cuerpo)
    bloques = [{"type": "thinking", "thinking": "", "signature": "simulada"}] if pensados else []
    return {
        "id": "msg_" + uuid.uuid4().hex[:20], "type": "message", "role": "assistant", "model": cuerpo["model"],
        "content": bloques + salida,
        "stop_reason": "max_tokens" if cortado else parada, "stop_sequence": None,
        "usage": {"input_tokens": entrada, "output_tokens": contar(escrito) + pensados,
                  "cache_creation_input_tokens": escritos, "cache_read_input_tokens": leidos,
                  "cache_creation": {"ephemeral_5m_input_tokens": escritos, "ephemeral_1h_input_tokens": 0}},
    }


def eventos_claude(r: dict):
    yield {"type": "message_start", "message": {**r, "content": [], "stop_reason": None,
                                               "usage": {**r["usage"], "output_tokens": 1}}}
    for i, b in enumerate(r["content"]):
        if b["type"] == "tool_use":
            yield {"type": "content_block_start", "index": i, "content_block": {**b, "input": {}}}
            for t in trozos(json.dumps(b["input"], ensure_ascii=False)):
                yield {"type": "content_block_delta", "index": i, "delta": {"type": "input_json_delta", "partial_json": t}}
            yield {"type": "content_block_stop", "index": i}
            continue
        campo, delta = ("text", "text_delta") if b["type"] == "text" else ("thinking", "thinking_delta")
        yield {"type": "content_block_start", "index": i, "content_block": {**b, campo: "", **({"citations": []} if b.get("citations") else {})}}
        for t in trozos(b[campo]):
            yield {"type": "content_block_delta", "index": i, "delta": {"type": delta, campo: t}}
        for c in b.get("citations") or []:
            yield {"type": "content_block_delta", "index": i, "delta": {"type": "citations_delta", "citation": c}}
        yield {"type": "content_block_stop", "index": i}
    yield {"type": "message_delta", "delta": {"stop_reason": r["stop_reason"], "stop_sequence": None}, "usage": r["usage"]}
    yield {"type": "message_stop"}


# --- OpenAI ---------------------------------------------------------------------------------------------------

def openai(cuerpo: dict) -> dict:
    entrada = cuerpo.get("input") or ""
    nuevos = [{"role": "user", "content": entrada}] if isinstance(entrada, str) else entrada
    previo = cuerpo.get("previous_response_id")
    if previo and previo not in guardadas:
        raise Fallo(404, f"Previous response with id '{previo}' not found.")
    historial = (guardadas[previo] if previo else []) + nuevos
    turnos = [(m["role"], texto_de(m["content"])) for m in historial if "role" in m]
    formato = (cuerpo.get("text") or {}).get("format") or {"type": "text"}
    paso: list | str = ""
    if cuerpo.get("tools"):
        pedidas = {m["call_id"] for m in historial if m.get("type") == "function_call"}
        dadas = {m["call_id"] for m in historial if m.get("type") == "function_call_output"}
        if pedidas != dadas:
            raise Fallo(400, f"No tool output found for function call {', '.join(sorted(pedidas ^ dadas))}.")
        historia = [{"que": "texto", "rol": m["role"], "texto": texto_de(m["content"])} if "role" in m
                    else {"que": "llamada", "nombre": m["name"], "args": json.loads(m["arguments"])}
                    if m["type"] == "function_call"
                    else {"que": "resultado", "texto": m["output"], "error": m["output"].startswith("Error")}
                    for m in historial if "role" in m or m.get("type") in ("function_call", "function_call_output")]
        paso = usar_herramientas(cuerpo.get("instructions") or "", historia,
                                 [{**h, "input_schema": h["parameters"]} for h in cuerpo["tools"]])
    texto = paso if isinstance(paso, str) and paso else "" if paso else contestar(
        cuerpo.get("instructions") or "", turnos, cuerpo["model"], formato.get("schema"),
        (cuerpo.get("reasoning") or {}).get("effort") or "medium")
    texto, cortado = recortar(texto, cuerpo.get("max_output_tokens") or 10**9)
    rid = "resp_" + uuid.uuid4().hex[:20]
    llamadas = [{"type": "function_call", "id": "fc_" + uuid.uuid4().hex[:20], "call_id": "call_" + uuid.uuid4().hex[:20],
                 "name": n, "arguments": json.dumps(a, ensure_ascii=False), "status": "completed"}
                for n, a in ([] if isinstance(paso, str) else paso)]
    if cuerpo.get("store", True):
        guardadas[rid] = historial + (llamadas or [{"role": "assistant", "content": texto}])
    tokens = (contar(cuerpo.get("instructions") or "") + sum(contar(t) for _, t in turnos)
              + contar(json.dumps(cuerpo.get("tools") or "")) + sum(contar(m.get("output", "")) for m in historial))
    estado = "incomplete" if cortado else "completed"
    return {
        "id": rid, "object": "response", "created_at": time.time(), "model": cuerpo["model"], "status": estado,
        "error": None, "incomplete_details": {"reason": "max_output_tokens"} if cortado else None,
        "instructions": cuerpo.get("instructions"), "metadata": {}, "previous_response_id": previo,
        "output": llamadas or [{"type": "message", "id": "msg_" + uuid.uuid4().hex[:20], "role": "assistant", "status": estado,
                    "content": [{"type": "output_text", "text": texto, "annotations": []}]}],
        "parallel_tool_calls": True, "temperature": None, "top_p": None, "tool_choice": "auto", "tools": [],
        "text": {"format": formato},
        "usage": {"input_tokens": tokens, "output_tokens": contar(texto), "total_tokens": tokens + contar(texto),
                  "input_tokens_details": {"cached_tokens": 0, "cache_write_tokens": 0},
                  "output_tokens_details": {"reasoning_tokens": 0}},
    }


def eventos_openai(r: dict):
    mensaje = r["output"][0]
    texto = mensaje["content"][0]["text"]
    lugar = {"item_id": mensaje["id"], "output_index": 0, "content_index": 0}
    vacia = {**r, "status": "in_progress", "output": [], "usage": None, "incomplete_details": None}
    lista = [{"type": "response.created", "response": vacia},
             {"type": "response.output_item.added", "output_index": 0, "item": {**mensaje, "content": []}},
             {"type": "response.content_part.added", **lugar,
              "part": {"type": "output_text", "text": "", "annotations": []}}]
    lista += [{"type": "response.output_text.delta", **lugar, "delta": t, "logprobs": []} for t in trozos(texto)]
    lista += [{"type": "response.output_text.done", **lugar, "text": texto, "logprobs": []},
              {"type": "response.content_part.done", **lugar, "part": mensaje["content"][0]},
              {"type": "response.output_item.done", "output_index": 0, "item": mensaje},
              {"type": "response." + r["status"], "response": r}]
    for n, e in enumerate(lista):
        yield {**e, "sequence_number": n}


# --- El servidor ----------------------------------------------------------------------------------------------

class Servidor(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *_):
        pass

    def responder(self, codigo: int, datos: dict, cabeceras: dict | None = None) -> None:
        cuerpo = json.dumps(datos, ensure_ascii=False).encode()
        self.send_response(codigo)
        for k, v in {"content-type": "application/json", "content-length": len(cuerpo), **(cabeceras or {})}.items():
            self.send_header(k, str(v))
        self.end_headers()
        self.wfile.write(cuerpo)

    def emitir(self, eventos, primero: float, por_token: float, cabeceras: dict) -> None:
        self.send_response(200)
        for k, v in {"content-type": "text/event-stream", "connection": "close", **cabeceras}.items():
            self.send_header(k, v)
        self.end_headers()
        self.close_connection = True
        time.sleep(primero)
        with cerrojo:
            cortar, control["cortar_stream"] = control["cortar_stream"], False
        for n, e in enumerate(eventos):
            if cortar and n == 8:
                return
            self.wfile.write(f"event: {e['type']}\ndata: {json.dumps(e, ensure_ascii=False)}\n\n".encode())
            self.wfile.flush()
            if "delta" in e["type"]:
                time.sleep(por_token)

    def do_POST(self):
        cuerpo = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))) or b"{}")
        rid = "req_" + uuid.uuid4().hex[:20]
        es_claude = self.path.startswith("/v1/messages")
        cabeceras = {"request-id" if es_claude else "x-request-id": rid}
        if self.path == "/_control":
            with cerrojo:
                control.update(cuerpo)
            return self.responder(200, control)
        try:
            clave = self.headers.get("x-api-key") or (self.headers.get("authorization") or "").removeprefix("Bearer ")
            preparar(cuerpo, clave)
            if self.path == "/v1/messages/count_tokens":
                total = contar(texto_de(cuerpo.get("system"))) + sum(contar(texto_de(m["content"])) for m in cuerpo["messages"])
                return self.responder(200, {"input_tokens": total}, cabeceras)
            if self.path not in ("/v1/messages", "/v1/responses"):
                raise Fallo(404, f"No existe {self.path}")
            r = claude(cuerpo) if es_claude else openai(cuerpo)
        except Fallo as f:
            if f.codigo == 429:
                cabeceras["retry-after"] = "1"
            error = {"type": ERRORES.get(f.codigo, "api_error"), "message": f.mensaje}
            return self.responder(f.codigo, {"type": "error", "error": error, "request_id": rid}, cabeceras)
        primero, por_token = MODELOS[cuerpo["model"]]
        if cuerpo.get("stream"):
            return self.emitir(eventos_claude(r) if es_claude else eventos_openai(r), primero, por_token, cabeceras)
        time.sleep(primero + por_token * r["usage"]["output_tokens"])
        self.responder(200, r, cabeceras)


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8100
    print(f"Proveedor simulado en http://127.0.0.1:{puerto}. Ctrl+C para parar.")
    try:
        ThreadingHTTPServer.request_queue_size = 128
        ThreadingHTTPServer(("127.0.0.1", puerto), Servidor).serve_forever()
    except KeyboardInterrupt:
        pass
