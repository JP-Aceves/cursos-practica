locals {
  nombre = "${var.prefijo}-intro"
  etiquetas = {
    proyecto       = var.prefijo
    gestionado-por = "terraform"
  }
}
