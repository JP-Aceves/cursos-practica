# Muelle

La práctica del curso Cloud Architect. Muelle vende billetes de barco: ochenta personas quieren la última plaza y solo puede llevársela una. La empresa, las personas y los datos son inventados.

## Qué hace falta

- Python 3.13 o 3.14 y [uv](https://docs.astral.sh/uv/).
- Terraform 1.16 o más nuevo.
- Unos 2 GB libres para los proveedores de Terraform.
- Una línea en `/etc/hosts`: `127.0.0.1 123456789012.localhost`

No hace falta cuenta de AWS ni de Azure. La nube de mentira es Moto, y Azure se prueba con un proveedor de mentira.

## Todo de una vez

    ./desde_cero.sh

## Por partes

    uv sync
    uv run moto_server -p 5000        # en otra terminal
    source ./entorno.sh
    cd infra/muelle && terraform init && terraform apply -var entorno=prod
    uv run python datos.py

## Qué hay

| Módulo | Ficheros |
|---|---|
| 01 Pensar | `cuentas.py`, `vuelta.py`, `desviar.py`, `infra/primero`, `infra/cuenta`, `infra/presupuesto` |
| 02 Redes | `plan_ip.py`, `alcance.py`, `conectar.py`, `infra/modulos/red` |
| 03 Identidad | `politicas.py`, `contraste.py`, `roles.py`, `barreras.py`, `oidc.py`, `infra/modulos/permisos` |
| 04 Arquitecturas | `computo.py`, `datos.py`, `cola.py`, `flujo.py`, `caida.py`, `infra/modulos/datos` |
| 05 Azure | `azure_rbac.py`, `paridad.py`, `infra/azure` |
| 06 Coste y proyecto | `factura.py`, `compromisos.py`, `revisar.py`, `desde_cero.sh` |

## Lo que no está probado

Nada de esto se ha creado en una cuenta de verdad. Los precios son de lista, en dólares, vistos el 22 de diciembre de 2026. `infra/presupuesto` solo se valida: la nube de mentira no lo admite.
