#!/usr/bin/env bash
# De una carpeta recién clonada a un servicio que contesta. Si esto no funciona, el proyecto no se puede enseñar.
set -euo pipefail
paso() { echo "[$SECONDS s] $*"; }

paso "datos";        python generar_envios.py; python generar_fotos.py; python generar_mensajes.py
mkdir -p modelos
paso "modelos";      python -c "import torch, transferir as t; torch.save(t.ajustada(150)[0].state_dict(), 'modelos/cajas.pt')"
                     python exportar.py; python trocear.py
paso "producción";   python publicar.py recta; python publicar.py arboles
paso "pruebas";      python -m pytest -q
paso "servicio"
python -m uvicorn api:app --port "${PUERTO:-8000}" --log-level warning & servicio=$!
trap 'kill $servicio' EXIT
for _ in $(seq 60); do python -c "import urllib.request as u; print(u.urlopen('http://localhost:${PUERTO:-8000}/salud').read().decode())" 2>/dev/null && break; sleep 1; done
paso "listo"
