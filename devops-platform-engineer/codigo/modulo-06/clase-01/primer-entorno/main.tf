resource "random_id" "sufijo" {
  byte_length = 2
}

resource "docker_network" "datos" {
  name = "${local.nombre}-red"
}

# keep_locally: destruir el entorno no borra una imagen que otros proyectos usan.
resource "docker_image" "redis" {
  name         = "redis:8"
  keep_locally = true
}

resource "docker_container" "cache" {
  name         = "${local.nombre}-cache-${random_id.sufijo.hex}"
  image        = docker_image.redis.image_id
  restart      = var.reinicio
  stop_timeout = 10
  networks_advanced {
    name = docker_network.datos.name
  }
  dynamic "labels" {
    for_each = local.etiquetas
    content {
      label = labels.key
      value = labels.value
    }
  }
}
