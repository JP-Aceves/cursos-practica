# plataforma-infra

La infraestructura de Taquilla como código, para el módulo 06 del curso DevOps Platform Engineer.
El módulo 07 la usa para montar Taquilla en AWS.

## Qué hay

| Carpeta | Qué es | Se ejecuta aquí |
|---|---|---|
| `modules/` | Siete módulos, uno por concepto, cada uno con su carpeta `tests/` | Sus pruebas, con simulaciones |
| `local/envs/dev` y `prod` | Los datos de Taquilla en Docker (PostgreSQL 18 y Redis 8), con backend `pg` | Sí |
| `local/kind` | Namespaces, cuota, configuración y Secret de Taquilla en un clúster de kind | Sí |
| `aws/estado` | El bucket del estado de cada entorno, con estado local | Solo `validate` |
| `aws/envs/dev` y `prod` | VPC, ECR, ECS Fargate con balanceador y los dos roles OIDC del pipeline, con backend S3 | Solo `validate` y pruebas |
| `operacion/` | Scripts: `backend-pg.sh`, `respaldar-estado.sh` y `calidad.sh` (el del módulo 02) | `calidad.sh` |
| `calidad-infra.sh` | `fmt`, `validate`, TFLint, pruebas y ShellCheck | Sí |
| `.github/workflows/infraestructura.yml` | actionlint, calidad, plan en la pull request y apply al fusionar, con OIDC | Solo `actionlint` |

El código de AWS no se ha aplicado nunca. Pasa `terraform validate`, `terraform test` con `mock_provider` y
TFLint con el plugin de AWS. Aplicarlo necesita la cuenta segura del módulo 07, clase 01.

## Decisiones

- **Directorios y no workspaces** para separar dev y prod: cada entorno tiene su backend, sus credenciales y
  sus diferencias a la vista. Con un workspace, un nombre sin el entorno acaba con dos estados dueños de lo mismo.
- **Versiones fijadas**: Terraform `~> 1.16.0`, proveedor de AWS `~> 6.0`, `docker` `~> 4.7`. Los lockfiles
  llevan las sumas de linux_amd64, linux_arm64 y darwin_arm64. Terraform 1.17 existe y no se usa en el curso.
- **Backend S3 con `use_lockfile`**, sin DynamoDB. El bucket del estado se crea aparte con `aws/estado`: versionado,
  cifrado, sin acceso público, solo por TLS y con `prevent_destroy`.
- **Dos roles por entorno, sin claves.** `oidc-github` crea el proveedor OIDC (uno por cuenta) y los roles `plan` y
  `aplicar`. Cada uno confía solo en un `sub` exacto de un entorno de GitHub (`dev-plan` o `dev`; el módulo rechaza
  comodines y un `sub` sin `environment:`). Los dos reciben solo lo que pide el backend S3 sobre su estado; solo
  `aplicar` puede sobrescribirlo. `plan` lleva además `ReadOnlyAccess`, que es amplio: el módulo 07 puede cambiarlo
  por una política propia. La política con la que `aplicar` despliega se escribe en el 07, con la cuenta.
- **El workflow** sigue el patrón del `ci.yml` del módulo 05: `permissions: {}`, cada job con lo mínimo, Actions
  por SHA y `ubuntu-24.04`. El plan no corre en pull requests de forks; el apply solo corre con un push a `main` y
  espera la aprobación del entorno protegido.
- **Backend `pg` para lo local**: PostgreSQL con un esquema por entorno.
- **Etiquetas comunes**: `default_tags` en AWS; etiquetas en Docker y Kubernetes.
- **Secretos sin estado**: el Secret de PostgreSQL usa un recurso efímero y un atributo de solo escritura.
- **Una puerta NAT por zona en prod y una en dev** (`nat = "por_zona"` y `"una"`): cada puerta se cobra por hora.
  `puertas_nat` dice cuántas crea cada entorno.

## Hallazgos de Trivy que se aceptan

| Hallazgo | Por qué |
|---|---|
| Listener sin HTTPS | Hasta el certificado y Route 53 del módulo 07 |
| Balanceador público | Es la entrada |
| Salida a cualquier IP | Las tareas bajan la imagen y escriben logs; con endpoints de VPC se cerraría |
| Cifrado con clave propia, logs de acceso y Flow Logs | Cuestan dinero: se activan con presupuesto |

## Cómo se ejecuta

```bash
./calidad-infra.sh                       # necesita terraform, tflint, shellcheck y jq
operacion/backend-pg.sh                  # PostgreSQL para el estado local
export PG_CONN_STR="postgres://postgres:estado-local@127.0.0.1:5432/terraform?sslmode=disable"
terraform -chdir=local/envs/dev init
terraform -chdir=local/envs/dev apply
```

Al terminar, `terraform destroy` en `local/envs/dev` y `local/envs/prod`. No se sube a Git el estado, `.terraform/`,
los planes guardados ni `respaldos/`.
