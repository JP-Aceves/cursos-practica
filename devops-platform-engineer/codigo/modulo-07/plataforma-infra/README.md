# plataforma-infra (módulo 07)

La infraestructura de Taquilla como código, ampliada para AWS. Es la copia de `plataforma-infra` del módulo 06
con la parte local (Docker y kind) quitada y todo lo de AWS añadido. **Nada de esto se ha aplicado nunca**: no
hay cuenta de AWS en la máquina donde se escribió. Está validado, probado con simulaciones y escaneado.

## Qué hay

| Carpeta | Qué es |
|---|---|
| `aws/estado` | Un bucket de estado por entorno (dev, prod, cuenta), con estado local y `prevent_destroy` |
| `aws/cuenta` | Lo que existe una vez por cuenta: presupuesto, proveedor OIDC de GitHub, etiquetas de costes e Identity Center |
| `aws/envs/dev` y `prod` | VPC, ECR, ECS Fargate tras un ALB con HTTPS, RDS con su secreto, Secrets Manager, alarmas de CloudWatch, tres roles OIDC y, opcionales, un servidor EC2 y EKS Auto Mode |
| `modules/` | Quince módulos, cada uno con su carpeta `tests/` (simulaciones con `mock_provider`) |
| `operacion/` | `calidad.sh` (módulo 02), `respaldar-estado.sh`, `poner-database-url.sh` y `revisar-sobras.sh` |
| `calidad-infra.sh` | `fmt`, `validate`, TFLint con el plugin de AWS, pruebas y ShellCheck |
| `.trivyignore.yaml` y `trivy.tfvars` | Hallazgos aceptados con su motivo, y valores para que Trivy vea los módulos opcionales |
| `.github/workflows/infraestructura.yml` | Calidad y Trivy, plan en la pull request y apply al fusionar, sin claves |

## Orden de montaje en tu cuenta

1. Cuenta segura a mano (clase 01): root con MFA y sin claves, Identity Center, `aws configure sso`.
2. `aws/estado` con `entorno = "cuenta"`, luego `dev` y `prod`. Estado local. Aplica una vez.
3. `aws/cuenta` con el bucket de la cuenta: `terraform init -backend-config="bucket=plataforma-tfstate-cuenta-<sufijo>"`.
4. `aws/envs/dev` con su `terraform.tfvars` (a partir del `.example`) y el mismo `-backend-config`.
5. Rellena el secreto de la base de datos: `operacion/poner-database-url.sh dev <endpoint> <secreto-rds-arn>`.
6. Variables de cada entorno de GitHub: `ROL_PLAN`, `ROL_APPLY`, `BUCKET_ESTADO` (este repositorio) y `ROL_DESPLIEGUE` y compañía (el de Taquilla).
7. Al terminar: `terraform destroy` y `operacion/revisar-sobras.sh`.

## Decisiones

- **Los nombres de bucket del estado no se escriben en el código.** Llevan el sufijo de tu cuenta, y un bloque
  `backend` no admite variables: el bucket se pasa con `-backend-config`.
- **El proveedor OIDC es único por cuenta**: lo crea `aws/cuenta`; los roles de cada entorno lo leen. Un rol de
  solo lectura para el plan, otro para el apply y un tercero, con permisos acotados, para desplegar Taquilla.
- **Permisos sobre el estado** (`oidc-github`, entrada `estado`): el rol del plan lee el estado y solo escribe y
  borra el `.tflock`, porque con `use_lockfile` el bloqueo es un objeto; el del apply escribe además el estado.
  El de despliegue no toca el estado. Cada `sub` es exacto, sin `*` y con `environment:`: tres validaciones,
  cada una con su prueba.
- **`ReadOnlyAccess` es amplia**: incluye `s3:Get*` en toda la cuenta, así que el rol del plan lee también
  objetos de otros buckets (no `GetSecretValue`). Se estrecha cuando se sepa qué lee el plan de verdad.
- **El rol del apply es casi administrador del entorno**: `PowerUserAccess` más IAM sobre
  `plataforma-<entorno>-*`, que incluye los roles del pipeline y el suyo propio. Lo que lo protege es que solo
  el entorno de GitHub `dev` o `prod`, con aprobación, puede asumirlo.
- **El bucket del estado** deniega cualquier petición sin TLS y lleva la etiqueta `Environment`.
- **Rutas con `aws_route`**, no con bloques `route` dentro de la tabla: quitar un bloque no borra la ruta.
- **Rol de ejecución y rol de tarea separados** en `servicio-ecs`. El de ejecución lee solo los secretos de su lista.
- **Terraform crea el contenedor del secreto, no su valor.** El valor entra con `put-secret-value` y no está en el estado.
- **La contraseña de RDS la gestiona RDS**: Terraform nunca la ve. `DATABASE_URL` se compone fuera
  (`poner-database-url.sh`) y se queda vieja cuando RDS rota la contraseña (cada siete días por defecto).
  ECS solo lee los secretos al arrancar una tarea: tras cada rotación hay que volver a ejecutar el script y forzar
  un despliegue nuevo, o pasar a leer las piezas del secreto de RDS (ver clase 03).

## Hallazgos de Trivy que se aceptan

Están en `.trivyignore.yaml`, uno por uno, con su motivo y limitados con `paths` al fichero donde salen:
balanceador público, salida abierta de las tareas, cifrado sin clave propia (S3 y SNS) y tres de EKS
(secretos sin KMS, API pública solo a tu IP).

## Cómo se ejecuta

```bash
./calidad-infra.sh                         # necesita terraform, tflint, shellcheck y jq
docker run --rm -v "$PWD:/w" -w /w aquasec/trivy:0.76.2 config --severity HIGH,CRITICAL \
  --ignorefile .trivyignore.yaml --tf-vars trivy.tfvars .
```

No se sube a Git el estado, `.terraform/`, los planes guardados ni `respaldos/`. `terraform.tfvars` sí, porque no
lleva secretos.
