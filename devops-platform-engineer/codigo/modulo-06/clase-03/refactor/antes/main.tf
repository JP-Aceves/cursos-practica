# Un solo volumen, con la dirección docker_volume.datos.
resource "docker_volume" "datos" {
  name = "${var.prefijo}-artefactos"
}
