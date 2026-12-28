data "aws_caller_identity" "actual" {}

locals {
  zonas  = ["eu-west-1a", "eu-west-1b"]
  region = "eu-west-1"
  cuenta = data.aws_caller_identity.actual.account_id
  nombre = "plataforma-prod"
  # La misma clave que el bloque backend de terraform.tf.
  estado = { bucket = var.bucket_estado, clave = "plataforma/prod/terraform.tfstate" }
}

module "artefactos" {
  source  = "../../../modules/bucket-artefactos"
  entorno = "prod"
  sufijo  = var.sufijo_cuenta
}

module "red" {
  source = "../../../modules/red"
  nombre = local.nombre
  zonas  = local.zonas
  nat    = "por_zona"
}

module "registro" {
  source = "../../../modules/registro"
  nombre = "taquilla-prod/api"
}

# El valor de este secreto lo pone una persona o un script con put-secret-value: nunca entra en el estado.
module "secreto_url_bd" {
  source      = "../../../modules/secreto"
  nombre      = "taquilla/prod/database-url"
  descripcion = "DATABASE_URL de Taquilla en prod. Se rellena con operacion/poner-database-url.sh."
}

module "certificado" {
  source  = "../../../modules/certificado"
  dominio = var.dominio
  zona_id = var.zona_id
}

module "servicio" {
  source            = "../../../modules/servicio-ecs"
  nombre            = "${local.nombre}-taquilla"
  region            = local.region
  vpc_id            = module.red.vpc_id
  subredes_publicas = module.red.subredes_publicas
  subredes_privadas = module.red.subredes_privadas
  imagen            = var.imagen
  replicas          = 2
  certificado_arn   = module.certificado.arn

  entorno_app = {
    PORT          = "3000"
    LOG_LEVEL     = "info"
    TRUST_PROXY   = "1"
    COOKIE_SEGURA = "true"
  }
  secretos = {
    DATABASE_URL = "${module.secreto_url_bd.arn}::"
  }
}

module "alias" {
  source           = "../../../modules/alias-dns"
  dominio          = var.dominio
  zona_id          = var.zona_id
  balanceador_dns  = module.servicio.dns_balanceador
  balanceador_zona = module.servicio.zona_balanceador
}

module "base_datos" {
  source            = "../../../modules/base-datos"
  nombre            = "${local.nombre}-taquilla"
  vpc_id            = module.red.vpc_id
  subredes_privadas = module.red.subredes_privadas
  sg_cliente_id     = module.servicio.sg_tareas_id
  version_postgres  = var.version_postgres
  multi_az          = true
  copias_dias       = 7
  proteger          = true
  sin_copia_final   = false
}

module "alarmas" {
  source   = "../../../modules/alarmas-ecs"
  nombre   = local.nombre
  cluster  = module.servicio.cluster
  servicio = module.servicio.servicio
  correos  = var.correos_alertas
}

module "servidor" {
  count     = var.crear_servidor ? 1 : 0
  source    = "../../../modules/servidor-ec2"
  nombre    = "${local.nombre}-practica"
  vpc_id    = module.red.vpc_id
  subred_id = module.red.subredes_privadas[0]
}

module "eks" {
  count                = var.crear_eks ? 1 : 0
  source               = "../../../modules/eks-auto"
  nombre               = "plataforma-prod-eks"
  version_kubernetes   = var.version_kubernetes
  subredes_privadas    = module.red.subredes_privadas
  acceso_publico       = length(var.mi_cidr) > 0
  cidrs_acceso_publico = var.mi_cidr
}

# El proveedor OIDC lo creó aws/cuenta: aquí solo se lee.
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

# El apply gestiona lo que crea este repositorio: PowerUser no incluye IAM, así que se le dan roles acotados por nombre.
# Ojo: plataforma-<entorno>-* incluye los roles del pipeline, también el suyo. En la práctica es administrador
# del entorno; lo protege el entorno de GitHub con aprobación, que es lo único que libera su sub.
data "aws_iam_policy_document" "apply_iam" {
  # El data source del proveedor OIDC lista los proveedores y lee el de GitHub.
  statement {
    actions   = ["iam:ListOpenIDConnectProviders"]
    resources = ["*"]
  }
  statement {
    actions   = ["iam:GetOpenIDConnectProvider"]
    resources = ["arn:aws:iam::${local.cuenta}:oidc-provider/token.actions.githubusercontent.com"]
  }
  statement {
    actions = [
      "iam:CreateRole", "iam:DeleteRole", "iam:GetRole", "iam:PassRole", "iam:UpdateAssumeRolePolicy",
      "iam:TagRole", "iam:UntagRole", "iam:ListRolePolicies", "iam:ListAttachedRolePolicies",
      "iam:AttachRolePolicy", "iam:DetachRolePolicy", "iam:PutRolePolicy", "iam:DeleteRolePolicy",
      "iam:GetRolePolicy", "iam:ListInstanceProfilesForRole", "iam:CreateInstanceProfile",
      "iam:DeleteInstanceProfile", "iam:GetInstanceProfile", "iam:AddRoleToInstanceProfile",
      "iam:RemoveRoleFromInstanceProfile", "iam:TagInstanceProfile", "iam:UntagInstanceProfile",
    ]
    resources = ["arn:aws:iam::${local.cuenta}:role/${local.nombre}-*", "arn:aws:iam::${local.cuenta}:instance-profile/${local.nombre}-*"]
  }
}

module "rol_plan" {
  source        = "../../../modules/oidc-github"
  nombre        = "${local.nombre}-plan"
  proveedor_arn = data.aws_iam_openid_connect_provider.github.arn
  subs          = var.subs_plan
  politicas     = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
  estado        = local.estado
}

module "rol_apply" {
  source        = "../../../modules/oidc-github"
  nombre        = "${local.nombre}-apply"
  proveedor_arn = data.aws_iam_openid_connect_provider.github.arn
  subs          = var.subs_apply
  politicas     = ["arn:aws:iam::aws:policy/PowerUserAccess"]
  politica_json = data.aws_iam_policy_document.apply_iam.json
  estado        = merge(local.estado, { escribe = true })
}

# Despliegue de la aplicación: subir la imagen, registrar una revisión de la tarea y actualizar el servicio. Nada más.
data "aws_iam_policy_document" "despliegue" {
  statement {
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }
  statement {
    actions = [
      "ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart",
      "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer",
    ]
    resources = [module.registro.arn]
  }
  statement {
    actions   = ["ecs:RegisterTaskDefinition", "ecs:DescribeTaskDefinition"]
    resources = ["*"]
  }
  statement {
    actions   = ["ecs:UpdateService", "ecs:DescribeServices"]
    resources = ["arn:aws:ecs:${local.region}:${local.cuenta}:service/${module.servicio.cluster}/${module.servicio.servicio}"]
  }
  statement {
    actions   = ["iam:PassRole"]
    resources = [module.servicio.rol_ejecucion_arn, module.servicio.rol_tarea_arn]
    condition {
      test     = "StringEquals"
      variable = "iam:PassedToService"
      values   = ["ecs-tasks.amazonaws.com"]
    }
  }
}

module "rol_despliegue" {
  source        = "../../../modules/oidc-github"
  nombre        = "${local.nombre}-despliegue"
  proveedor_arn = data.aws_iam_openid_connect_provider.github.arn
  subs          = var.subs_despliegue
  politica_json = data.aws_iam_policy_document.despliegue.json
}
