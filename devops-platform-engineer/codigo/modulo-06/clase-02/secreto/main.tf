resource "random_password" "base" {
  length  = 20
  special = false
}

output "clave" {
  description = "Contraseña de la base de datos."
  value       = random_password.base.result
  sensitive   = true
}
