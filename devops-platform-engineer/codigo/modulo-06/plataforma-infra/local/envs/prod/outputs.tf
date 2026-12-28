output "red" {
  description = "Red Docker de los datos del entorno."
  value       = module.datos.red
}

output "contenedores" {
  description = "Contenedores de datos del entorno."
  value       = module.datos.contenedores
}

output "cadena_postgres" {
  description = "Cadena de conexión: sensitive la oculta en pantalla, no en el estado."
  value       = module.datos.cadena_postgres
  sensitive   = true
}
