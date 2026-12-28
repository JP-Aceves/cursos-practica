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
    texto = contestar(texto_de(cuerpo.get("system")), turnos, cuerpo["model"], formato and formato["schema"], esfuerzo)
    pensados = 0 if cuerpo["model"] in PEQUENOS else ESFUERZO[esfuerzo]
    texto, cortado = recortar(texto, cuerpo["max_tokens"] - pensados)
    with cerrojo:
        entrada, escritos, leidos = uso_de_cache(cuerpo)
    bloques = [{"type": "thinking", "thinking": "", "signature": "simulada"}] if pensados else []
    return {
        "id": "msg_" + uuid.uuid4().hex[:20], "type": "message", "role": "assistant", "model": cuerpo["model"],
        "content": bloques + [{"type": "text", "text": texto}],
        "stop_reason": "max_tokens" if cortado else "end_turn", "stop_sequence": None,
        "usage": {"input_tokens": entrada, "output_tokens": contar(texto) + pensados,
                  "cache_creation_input_tokens": escritos, "cache_read_input_tokens": leidos,
                  "cache_creation": {"ephemeral_5m_input_tokens": escritos, "ephemeral_1h_input_tokens": 0}},
    }


def eventos_claude(r: dict):
    yield {"type": "message_start", "message": {**r, "content": [], "stop_reason": None,
                                               "usage": {**r["usage"], "output_tokens": 1}}}
    for i, b in enumerate(r["content"]):
        campo, delta = ("text", "text_delta") if b["type"] == "text" else ("thinking", "thinking_delta")
        yield {"type": "content_block_start", "index": i, "content_block": {**b, campo: ""}}
        for t in trozos(b[campo]):
            yield {"type": "content_block_delta", "index": i, "delta": {"type": delta, campo: t}}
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
    historial = (guardadas[previo] if previo else []) + [m for m in nuevos if "role" in m]
    turnos = [(m["role"], texto_de(m["content"])) for m in historial]
    formato = (cuerpo.get("text") or {}).get("format") or {"type": "text"}
    texto = contestar(cuerpo.get("instructions") or "", turnos, cuerpo["model"], formato.get("schema"),
                      (cuerpo.get("reasoning") or {}).get("effort") or "medium")
    texto, cortado = recortar(texto, cuerpo.get("max_output_tokens") or 10**9)
    rid = "resp_" + uuid.uuid4().hex[:20]
    if cuerpo.get("store", True):
        guardadas[rid] = historial + [{"role": "assistant", "content": texto}]
    tokens = contar(cuerpo.get("instructions") or "") + sum(contar(t) for _, t in turnos)
    estado = "incomplete" if cortado else "completed"
    return {
        "id": rid, "object": "response", "created_at": time.time(), "model": cuerpo["model"], "status": estado,
        "error": None, "incomplete_details": {"reason": "max_output_tokens"} if cortado else None,
        "instructions": cuerpo.get("instructions"), "metadata": {}, "previous_response_id": previo,
        "output": [{"type": "message", "id": "msg_" + uuid.uuid4().hex[:20], "role": "assistant", "status": estado,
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
        ThreadingHTTPServer(("127.0.0.1", puerto), Servidor).serve_forever()
    except KeyboardInterrupt:
        pass
