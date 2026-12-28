variable "dominio" {
  type        = string
  description = "Nombre que apunta al balanceador."
}

variable "zona_id" {
  type        = string
  description = "Zona alojada de Route 53 donde se crea el registro."
}

variable "balanceador_dns" {
  type        = string
  description = "Nombre DNS del balanceador (salida de servicio-ecs)."
}

variable "balanceador_zona" {
  type        = string
  description = "Identificador de zona del balanceador (canonical hosted zone), no el de tu zona."
}
