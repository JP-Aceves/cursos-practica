locals {
  base = "${var.prefijo}-${var.entorno}"
  # Las mismas etiquetas en todo lo que crea el módulo: sirven para saber de quién es cada recurso.
  etiquetas = {
    proyecto       = var.prefijo
    entorno        = var.entorno
    gestionado-por = "terraform"
  }
  volumenes = toset(["postgres", "redis"])
}

resource "random_password" "postgres" {
  length  = 24
  special = false
}

resource "docker_network" "datos" {
  name = "${local.base}-red"
  dynamic "labels" {
    for_each = local.etiquetas
    content {
      label = labels.key
      value = labels.value
    }
  }
}

# La primera versión del módulo tenía un solo volumen, docker_volume.datos.
# El bloque moved lo conserva para quien aún tenga ese estado.
resource "docker_volume" "datos" {
  for_each = local.volumenes
  name     = "${local.base}-${each.key}"
  dynamic "labels" {
    for_each = local.etiquetas
    content {
      label = labels.key
      value = labels.value
    }
  }
}

moved {
  from = docker_volume.datos
  to   = docker_volume.datos["postgres"]
}

# keep_locally evita que un destroy borre una imagen que usan otros proyectos.
resource "docker_image" "postgres" {
  name         = var.imagen_postgres
  keep_locally = true
}

resource "docker_image" "redis" {
  name         = var.imagen_redis
  keep_locally = true
}

resource "docker_container" "postgres" {
  name         = "${local.base}-postgres"
  image        = docker_image.postgres.image_id
  restart      = "unless-stopped"
  stop_timeout = 10
  env          = ["POSTGRES_PASSWORD=${random_password.postgres.result}", "POSTGRES_DB=taquilla"]
  networks_advanced {
    name    = docker_network.datos.name
    aliases = ["postgres"]
  }
  volumes {
    volume_name    = docker_volume.datos["postgres"].name
    container_path = "/var/lib/postgresql"
  }
  dynamic "labels" {
    for_each = local.etiquetas
    content {
      label = labels.key
      value = labels.value
    }
  }
}

resource "docker_container" "redis" {
  name         = "${local.base}-redis"
  image        = docker_image.redis.image_id
  restart      = "unless-stopped"
  stop_timeout = 10
  memory       = var.memoria_redis_mb
  # Docker fija el swap al doble de memory si no se dice; sin esta línea cada plan propone quitarlo.
  memory_swap = var.memoria_redis_mb * 2
  command     = ["redis-server", "--appendonly", "yes"]
  networks_advanced {
    name    = docker_network.datos.name
    aliases = ["redis"]
  }
  volumes {
    volume_name    = docker_volume.datos["redis"].name
    container_path = "/data"
  }
  dynamic "labels" {
    for_each = local.etiquetas
    content {
      label = labels.key
      value = labels.value
    }
  }
}
