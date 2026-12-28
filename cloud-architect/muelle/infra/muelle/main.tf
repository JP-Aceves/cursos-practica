terraform {
  required_version = ">= 1.16"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.75" }
  }
}

provider "aws" {
  s3_use_path_style = true # solo hace falta con la nube de mentira
  default_tags { tags = { proyecto = "muelle", entorno = var.entorno, equipo = "plataforma" } }
}

variable "entorno" {
  type        = string
  description = "pruebas o prod"
  validation {
    condition     = contains(["pruebas", "prod"], var.entorno)
    error_message = "El entorno es pruebas o prod."
  }
}

locals {
  nombre = "muelle-${var.entorno}"
  bloque = { pruebas = "10.1.0.0/16", prod = "10.0.0.0/16" }[var.entorno]
}

module "red" {
  source       = "../modulos/red"
  nombre       = local.nombre
  bloque       = local.bloque
  zonas        = ["eu-south-2a", "eu-south-2b"]
  nat_por_zona = var.entorno == "prod"
}

module "datos" {
  source = "../modulos/datos"
  nombre = local.nombre
}

module "permisos" {
  source      = "../modulos/permisos"
  nombre      = local.nombre
  tabla       = module.datos.tabla
  cubo        = module.datos.cubo
  cola        = module.datos.cola
  repositorio = "muelle@123456/tienda@456789"
}

output "vpc" { value = module.red.vpc }
output "subredes" { value = module.red.subredes }
output "grupos" { value = module.red.grupos }
output "cola_url" { value = module.datos.cola_url }
