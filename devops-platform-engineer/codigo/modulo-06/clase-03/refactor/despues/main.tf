# Un volumen por clave. El existente pasa a docker_volume.datos["artefactos"] sin tocarlo.
resource "docker_volume" "datos" {
  for_each = toset(["artefactos", "logs"])
  name     = "${var.prefijo}-${each.key}"
}

moved {
  from = docker_volume.datos
  to   = docker_volume.datos["artefactos"]
}
