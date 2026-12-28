output "bucket_artefactos" {
  description = "Bucket de artefactos del entorno."
  value       = module.artefactos.nombre
}

output "url_registro" {
  description = "Dirección del repositorio de imágenes."
  value       = module.registro.url
}

output "dns_balanceador" {
  description = "Nombre DNS del balanceador de Taquilla."
  value       = module.servicio.dns_balanceador
}

output "rol_plan" {
  description = "ARN del rol del plan: la variable ROL_PLAN del entorno de GitHub."
  value       = module.pipeline.roles_arn["plan"]
}

output "rol_aplicar" {
  description = "ARN del rol que aplica: la variable ROL_APPLY del entorno protegido."
  value       = module.pipeline.roles_arn["aplicar"]
}

output "puertas_nat" {
  description = "Puertas NAT del entorno: cada una cuesta dinero por hora."
  value       = module.red.puertas_nat
}
