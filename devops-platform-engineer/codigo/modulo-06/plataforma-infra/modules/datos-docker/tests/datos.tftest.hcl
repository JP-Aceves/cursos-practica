mock_provider "docker" {}
mock_provider "random" {}

variables {
  prefijo = "prueba"
}

run "los_nombres_llevan_prefijo_y_entorno" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = docker_network.datos.name == "prueba-dev-red"
    error_message = "La red debe llamarse prefijo-entorno-red."
  }
  assert {
    condition     = docker_container.postgres.name == "prueba-dev-postgres" && docker_container.redis.name == "prueba-dev-redis"
    error_message = "Los contenedores deben llevar prefijo y entorno."
  }
}

run "un_volumen_por_servicio" {
  command = plan
  variables {
    entorno = "prod"
  }
  assert {
    condition     = length(docker_volume.datos) == 2 && docker_volume.datos["postgres"].name == "prueba-prod-postgres"
    error_message = "Debe haber un volumen para PostgreSQL y otro para Redis."
  }
}

run "la_cadena_de_conexion_es_sensible" {
  command = plan
  variables {
    entorno = "dev"
  }
  assert {
    condition     = nonsensitive(startswith(output.cadena_postgres, "postgres://postgres:"))
    error_message = "La cadena de conexión debe empezar por postgres://postgres:."
  }
}

run "redis_necesita_memoria_minima" {
  command = plan
  variables {
    entorno          = "dev"
    memoria_redis_mb = 8
  }
  expect_failures = [var.memoria_redis_mb]
}
