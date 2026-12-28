variable "nombre" {
  type        = string
  description = "Nombre del repositorio de imágenes, por ejemplo taquilla/api."
}

variable "conservar" {
  type        = number
  description = "Cuántas imágenes se conservan; el resto se borra solo."
  default     = 20
  validation {
    condition     = var.conservar >= 1
    error_message = "conservar debe ser al menos 1."
  }
}
