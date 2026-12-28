IMAGEN ?= compas-entrenar:local
CAJA = docker run --rm -v /tmp/humo/datos:/trabajo/datos \
       -v /tmp/humo/salida:/trabajo/salida $(IMAGEN)

pruebas:
	uv run ruff check .
	uv run ruff format --check .
	uv run pytest -q

cadena:
	uv run python -m compas.generar
	uv run python -m compas.preparar
	uv run python -m compas.entrenar
	uv run python -m compas.puerta_minima

imagen:
	docker build -f docker/entrenar.Dockerfile -t $(IMAGEN) .

humo:
	rm -rf /tmp/humo && mkdir -p /tmp/humo/salida
	cp -r datos /tmp/humo/ && chmod -R a+rwX /tmp/humo
	$(CAJA)
	$(CAJA) compas.puerta_minima

avisos:
	docker run --rm --entrypoint promtool -v $(CURDIR)/vigilancia:/v \
	  prom/prometheus:v3.13.4 test rules /v/avisos_prueba.yml

.PHONY: avisos pruebas cadena imagen humo
