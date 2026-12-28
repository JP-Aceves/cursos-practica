output "contenedor" {
  description = "Nombre del contenedor de caché."
  value       = docker_container.cache.name
}

output "red" {
  description = "Red a la que se une."
  value       = docker_network.datos.name
}
