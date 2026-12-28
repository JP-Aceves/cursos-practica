output "red" {
  description = "Nombre de la red Docker de los datos."
  value       = docker_network.datos.name
}

output "contenedores" {
  description = "Nombres de los contenedores de datos."
  value = {
    postgres = docker_container.postgres.name
    redis    = docker_container.redis.name
  }
}

output "cadena_postgres" {
  description = "Cadena de conexión a PostgreSQL. Lleva la contraseña: sensitive la oculta en pantalla, no en el estado."
  value       = "postgres://postgres:${random_password.postgres.result}@postgres:5432/taquilla"
  sensitive   = true
}
