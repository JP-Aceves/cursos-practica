output "bucket_artefactos" {
  description = "Bucket de artefactos del entorno."
  value       = module.artefactos.nombre
}

output "url_registro" {
  description = "Dirección del repositorio de imágenes."
  value       = module.registro.url
}

output "direccion" {
  description = "Dirección final de Taquilla, con HTTPS."
  value       = "https://${module.alias.fqdn}"
}

output "roles_pipeline" {
  description = "ARN de los tres roles que asumen los workflows por OIDC."
  value = {
    plan       = module.rol_plan.rol_arn
    apply      = module.rol_apply.rol_arn
    despliegue = module.rol_despliegue.rol_arn
  }
}

output "puertas_nat" {
  description = "Puertas NAT del entorno: cada una cuesta dinero por hora."
  value       = module.red.puertas_nat
}

output "base_de_datos" {
  description = "Dirección de la base de datos y secreto con la contraseña del administrador."
  value = {
    endpoint = module.base_datos.endpoint
    secreto  = module.base_datos.secreto_arn
  }
}

output "alarmas" {
  description = "Alarmas de CloudWatch del servicio."
  value       = module.alarmas.alarmas
}
