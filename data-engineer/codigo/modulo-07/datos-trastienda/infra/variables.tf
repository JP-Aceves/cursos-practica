variable "proyecto" {
  type        = string
  description = "Identificador del proyecto de Google Cloud. Sin valor por defecto: no hay cuenta."

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{4,28}[a-z0-9]$", var.proyecto))
    error_message = "El proyecto va en minúsculas, con cifras y guiones, de 6 a 30 caracteres."
  }
}

variable "region" {
  type    = string
  default = "europe-west1"
}

variable "ubicacion" {
  type        = string
  default     = "EU"
  description = "Dónde viven el bucket y los datasets: los dos en la misma ubicación."
}

variable "analistas" {
  type        = string
  description = "Grupo que lee solo gold, con el prefijo group: de IAM."
  default     = "group:analistas@trastienda.example"
}

variable "laboratorio" {
  type        = bool
  default     = false
  description = "Solo en un laboratorio se permite borrar un bucket con datos."
}
