locals {
  zonas = ["eu-west-1a", "eu-west-1b"]
}

module "artefactos" {
  source  = "../../../modules/bucket-artefactos"
  entorno = "prod"
  sufijo  = var.sufijo_cuenta
}

module "red" {
  source = "../../../modules/red"
  nombre = "plataforma-prod"
  zonas  = local.zonas
  nat    = "por_zona"
}

module "registro" {
  source = "../../../modules/registro"
  nombre = "taquilla-prod/api"
}

module "servicio" {
  source            = "../../../modules/servicio-ecs"
  nombre            = "plataforma-prod-taquilla"
  region            = "eu-west-1"
  vpc_id            = module.red.vpc_id
  subredes_publicas = module.red.subredes_publicas
  subredes_privadas = module.red.subredes_privadas
  imagen            = var.imagen
  replicas          = 2
}

# Dos roles: el del plan, que solo lee, y el del apply. Cada uno lo asume solo su entorno de GitHub.
module "pipeline" {
  source = "../../../modules/oidc-github"
  nombre = "plataforma-prod-pipeline"
  estado = {
    bucket = "plataforma-tfstate-prod"
    clave  = "plataforma/prod/terraform.tfstate"
  }
  roles = {
    plan = {
      subs      = var.subs_plan
      politicas = ["arn:aws:iam::aws:policy/ReadOnlyAccess"]
    }
    # La política con la que despliega se escribe en el módulo 07, con la cuenta delante.
    aplicar = {
      subs    = var.subs_aplicar
      escribe = true
    }
  }
}
